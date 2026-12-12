package app.shiyu.journal;

import android.content.*;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.os.CancellationSignal;
import org.json.*;
import java.time.*;
import java.time.temporal.*;
import java.util.*;

final class Organizer {
    final Shiyu app; final Ledger db; final SharedPreferences prefs;
    static final List<String> KINDS=Arrays.asList("task","event","course","idea","note","habit","checklist");
    Organizer(Shiyu app){this.app=app;db=app.db;prefs=app.getSharedPreferences("zhili",0);if(!options().has("semester"))try{options(options().put("semester",LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).toString()));}catch(JSONException e){throw new IllegalStateException(e);}}
    static JSONObject object(String raw){try{return new JSONObject(raw);}catch(Exception e){return new JSONObject();}}
    JSONObject options(){return object(prefs.getString("options","{}"));}
    void options(JSONObject value){prefs.edit().putString("options",value.toString()).apply();}
    static JSONObject json(Ledger.Item i) throws JSONException {
        JSONObject o=object(i.metadata);return o.put("id",i.id).put("version",i.version).put("title",i.title).put("kind",i.kind).put("detail",i.detail)
                .put("category",i.category).put("due",i.due).put("done",i.done).put("source",i.source);
    }
    static Ledger.Item item(JSONObject o) throws JSONException {
        Ledger.Item i=new Ledger.Item();i.id=o.optLong("id");i.version=o.optLong("version");i.source=o.optLong("source");
        i.title=o.getString("title").trim();i.detail=o.optString("detail");i.category=o.optString("category","生活").trim();i.kind=o.optString("kind","task");
        if(i.title.isEmpty()||i.title.length()>240||!KINDS.contains(i.kind)||i.category.isEmpty())throw new IllegalArgumentException("请检查标题、类型和分类");
        i.done=o.optBoolean("done");i.due=o.optLong("due");
        JSONObject meta=new JSONObject(o.toString());
        for(String k:new String[]{"id","version","source","title","detail","category","kind","done","due","draft","reply"})meta.remove(k);
        i.metadata=meta.toString();return i;
    }
    SQLiteDatabase sql(){return db.getWritableDatabase();}
    JSONArray rows(String query,String...args)throws JSONException {
        return rows(null,query,args);
    }
    private JSONArray rows(CancellationSignal cancellation,String query,String...args)throws JSONException {
        JSONArray out=new JSONArray();
        try(Cursor c=sql().rawQuery(query,args,cancellation)){
            while(c.moveToNext()){JSONObject r=new JSONObject();for(int j=0;j<c.getColumnCount();j++){
                String k=c.getColumnName(j);if(c.getType(j)==Cursor.FIELD_TYPE_INTEGER)r.put(k,c.getLong(j));else r.put(k,c.getString(j));
            }out.put(r);}
        }return out;
    }
    static JSONObject profile(Keys k)throws Exception{
        return new JSONObject().put("base",k.base()).put("model",k.model()).put("active",k.active()).put("hasKey",k.hasKey()).put("configured",k.configured());
    }
    JSONObject messagePage(long session,long through,int limit)throws JSONException {
        limit=Math.max(1,limit);
        JSONArray messages=rows("SELECT * FROM (SELECT * FROM msg WHERE session_id=? AND id<=? ORDER BY id DESC LIMIT ?) ORDER BY id",
                Long.toString(session),Long.toString(through),Long.toString((long)limit+1));
        boolean earlier=messages.length()>limit;
        if(earlier)messages.remove(0);
        long from=messages.length()==0?Long.MAX_VALUE:messages.getJSONObject(0).getLong("id");
        String page="(SELECT id FROM msg WHERE session_id=? AND id BETWEEN ? AND ?)";
        String[] bounds={Long.toString(session),Long.toString(from),Long.toString(through)};
        return new JSONObject().put("messages",messages).put("earlier",earlier)
                .put("links",rows("SELECT * FROM message_item WHERE message_id IN "+page+" ORDER BY rowid",bounds))
                .put("linkedItems",items("id IN (SELECT item_id FROM message_item WHERE message_id IN "+page+")",bounds))
                .put("attachments",rows("SELECT message,name,mime,(uri='') AS missing FROM attachment WHERE message IN "+page,bounds));
    }
    JSONArray sessions(long before)throws JSONException{
        return rows("SELECT session_id AS id,COUNT(*) AS count,MIN(at) AS started,MAX(at) AS updated,"+
            "(SELECT substr(body,1,48) FROM msg m WHERE m.session_id=s.session_id ORDER BY id LIMIT 1) AS title "+
            "FROM msg s WHERE session_id<? GROUP BY session_id ORDER BY session_id DESC LIMIT 41",Long.toString(before));
    }
    JSONArray searchMessages(String query,long before,CancellationSignal cancellation)throws JSONException{
        String term=query.trim();
        if(term.isEmpty() || term.length()>160)throw new IllegalArgumentException("请输入 1 至 160 个字符");
        int length=Math.max(120,term.length()+48);
        return rows(cancellation,"SELECT id,role,at,session_id,substr(body,max(1,instr(lower(body),lower(?))-24),?) AS excerpt "+
                "FROM msg WHERE id<? AND instr(lower(body),lower(?))>0 ORDER BY id DESC LIMIT 41",
                term,Integer.toString(length),Long.toString(before),term);
    }
    JSONArray items(String where,String... args)throws JSONException{
        JSONArray result=new JSONArray();
        for(Ledger.Item i:db.list(where,args))result.put(json(i));
        return result;
    }
    private static final String IN_DATES="(agenda_first<=? AND agenda_last>=?) OR (agenda_first IS NULL AND due>=? AND due<?)";
    JSONArray agendaDates(LocalDate from,LocalDate to,boolean active)throws JSONException{
        ZoneId zone=ZoneId.systemDefault();
        String where=IN_DATES;
        if(active)where+=" OR (done=0 AND (kind IN ('task','checklist','course','habit') OR due>0 OR agenda_first<=?))"+
                " OR id=(SELECT MAX(id) FROM item WHERE kind='idea')";
        List<String> args=new ArrayList<>(Arrays.asList(to.toString(),from.toString(),
                Long.toString(from.atStartOfDay(zone).toInstant().toEpochMilli()),
                Long.toString(to.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli())));
        if(active)args.add(LocalDate.now().toString());
        return items(where,args.toArray(new String[0]));
    }
    JSONObject snapshot(long requestedSession,long through,int limit,long knownRevision)throws Exception {
        Shiyu.Generation job=app.current;
        long revision=android.database.DatabaseUtils.longForQuery(sql(),"SELECT value FROM archive_revision",null);
        long current=db.currentSession();
        long session=requestedSession>0?requestedSession:current;
        if(session!=current && android.database.DatabaseUtils.longForQuery(sql(),"SELECT EXISTS(SELECT 1 FROM msg WHERE session_id=?)",new String[]{Long.toString(session)})==0)session=current;
        JSONObject state=messagePage(session,through,limit).put("session",session).put("currentSession",current).put("itemRevision",revision);
        if(revision!=knownRevision){
            LocalDate today=LocalDate.now();
            LocalDate from=today.minusDays(14),to=today.plusDays(35);
            state.put("items",agendaDates(from,to,true)).put("agendaFrom",from.toString()).put("agendaTo",to.toString())
                .put("allCategories",rows("SELECT category AS name,COUNT(*) AS count FROM item GROUP BY category"))
                .put("totalItems",android.database.DatabaseUtils.queryNumEntries(sql(),"item"));
        }
        return state
            .put("drafts",rows("SELECT d.*,m.session_id FROM draft d JOIN msg m ON m.id=d.source ORDER BY d.id"))
            .put("categoryDefs",rows("SELECT * FROM category ORDER BY position,name")).put("options",options())
            .put("text",profile(app.keys)).put("vision",profile(app.vision)).put("busy",job!=null)
            .put("turn",job==null?0:job.turn).put("stage",job==null?"":job.stage)
            .put("notifications",Bells.permitted(app)).put("exact",Bells.precise(app));
    }
    void category(String old,String name,String color,int position)throws JSONException{
        if(name.isEmpty()||name.length()>32||!Arrays.asList("blue","indigo","green","violet","amber","rose").contains(color))throw new IllegalArgumentException("请检查分类名称和配色");
        SQLiteDatabase sql=sql();sql.beginTransaction();
        try{
            if(!old.equals(name)){
                if(rows("SELECT name FROM category WHERE name=? UNION SELECT category FROM item WHERE category=?",name,name).length()>0)throw new IllegalArgumentException("已有同名分类");
                sql.execSQL("UPDATE item SET category=?,version=version+1 WHERE category=?",new Object[]{name,old});
                ArchivePage.reindex(sql,"category=?",new String[]{name});
                if(!old.isEmpty()){
                    sql.execSQL("UPDATE category_alias SET name=? WHERE name=?",new Object[]{name,old});
                    sql.execSQL("INSERT OR REPLACE INTO category_alias VALUES(?,?)",new Object[]{old,name});
                }
                JSONArray drafts=rows("SELECT id,payload FROM draft");
                for(int n=0;n<drafts.length();n++){
                    JSONObject row=drafts.getJSONObject(n),d=object(row.getString("payload"));
                    if(d.optString("category").equals(old)){
                        d.put("category",name);Ledger.Item target=db.get(d.optLong("id"));
                        if(target!=null&&target.category.equals(name)&&target.version==d.optLong("version")+1)d.put("version",target.version);
                        sql.execSQL("UPDATE draft SET payload=? WHERE id=?",new Object[]{d.toString(),row.getLong("id")});
                    }
                }
            }
            sql.delete("category","name=?",new String[]{old});
            sql.delete("category_alias","alias=?",new String[]{name});
            JSONArray ordered=rows("SELECT name FROM category ORDER BY position,name");
            for(int n=0;n<ordered.length();n++)sql.execSQL("UPDATE category SET position=? WHERE name=?",new Object[]{n>=position?n+1:n,ordered.getJSONObject(n).getString("name")});
            sql.execSQL("INSERT INTO category VALUES(?,?,?)",new Object[]{name,color,position});sql.setTransactionSuccessful();
        }finally{sql.endTransaction();}
    }
    void removeUnusedCategory(String name)throws JSONException{
        SQLiteDatabase sql=sql();sql.beginTransaction();
        try{
            if(rows("SELECT 1 FROM item WHERE category=? LIMIT 1",name).length()>0)
                throw new IllegalArgumentException("此分类下已有记录，可在归档分类栏取消显示");
            JSONArray drafts=rows("SELECT payload FROM draft");
            for(int j=0;j<drafts.length();j++)
                if(name.equals(object(drafts.getJSONObject(j).getString("payload")).optString("category")))
                    throw new IllegalArgumentException("此分类仍有待确认的整理卡");
            sql.delete("category_alias","alias=? OR name=?",new String[]{name,name});
            sql.delete("category","name=?",new String[]{name});
            sql.setTransactionSuccessful();
        }finally{sql.endTransaction();}
    }
    void propose(long reply,long source,Ledger.Item i)throws JSONException{
        sql().execSQL("INSERT INTO draft(reply,source,payload) VALUES(?,?,?)",new Object[]{reply,source,json(i).toString()});
    }
    void accept(JSONArray choices,String category)throws Exception{
        ArrayList<Ledger.Item> saved=new ArrayList<>();SQLiteDatabase sql=sql();sql.beginTransaction();
        try{
            for(int j=0;j<choices.length();j++){
                long id=choices.getLong(j);JSONArray found=rows("SELECT * FROM draft WHERE id=?",""+id);if(found.length()==0)continue;
                JSONObject r=found.getJSONObject(0),o=object(r.getString("payload"));Ledger.Item i=item(o);
                if(!category.isEmpty())i.category=category;
                if(i.id==0)i.source=r.getLong("source");
                if(i.kind.equals("course")||i.kind.equals("habit"))recurring(i,System.currentTimeMillis());
                db.save(i);db.link(r.getLong("reply"),i.id);
                sql.delete("draft","id=?",new String[]{""+id});saved.add(i);
            }
            sql.setTransactionSuccessful();
        }finally{sql.endTransaction();}
        for(Ledger.Item i:saved)Bells.sync(app,i);
    }
    void edit(JSONObject o,long draft)throws Exception{
        if(draft!=0){
            JSONArray found=rows("SELECT payload FROM draft WHERE id=?",""+draft);
            if(found.length()==0)throw new IllegalArgumentException("这张卡片已处理");
            JSONObject original=object(found.getJSONObject(0).getString("payload"));
            o.put("id",original.optLong("id")).put("source",original.optLong("source")).put("version",original.optLong("version"));item(o);
            sql().execSQL("UPDATE draft SET payload=? WHERE id=?",new Object[]{o.toString(),draft});return;
        }
        Ledger.Item i=item(o);if(i.kind.equals("course")||i.kind.equals("habit"))recurring(i,System.currentTimeMillis());
        db.save(i);Bells.sync(app,i);
    }
    void recurring(Ledger.Item i,long after)throws JSONException{
        recurring(i,after,ZoneId.systemDefault(),options().optString("semester"));
    }
    static void recurring(Ledger.Item i,long after,ZoneId zone,String semesterStart)throws JSONException{
        JSONObject m=object(i.metadata);String clock=m.optString("clock");i.due=0;if(i.done||clock.isEmpty())return;
        LocalTime time=LocalTime.parse(clock);LocalDate start=Instant.ofEpochMilli(after).atZone(zone).toLocalDate();
        LocalDate semester=(semesterStart.isEmpty()?start:LocalDate.parse(semesterStart)).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        for(int d=0;d<380;d++){
            LocalDate date=start.plusDays(d);int day=date.getDayOfWeek().getValue();
            if(i.kind.equals("course")){
                if(date.isBefore(semester))continue;
                long w=ChronoUnit.WEEKS.between(semester,date)+1;String parity=m.optString("parity","all");
                if(day!=m.optInt("weekday",1)||w<m.optInt("firstWeek",1)||w>m.optInt("lastWeek",16)||("odd".equals(parity)&&w%2==0)||("even".equals(parity)&&w%2!=0))continue;
            }else if(m.optString("frequency").equals("weekdays")&&day>5)continue;
            long at=date.atTime(time).atZone(zone).toInstant().toEpochMilli()-60000L*m.optInt("advance",0);
            if(at>after){i.due=at;return;}
        }
    }
    boolean checkedToday(Ledger.Item i){
        JSONArray days=object(i.metadata).optJSONArray("logs");if(days==null)return false;
        String today=LocalDate.now().toString();
        for(int n=0;n<days.length();n++)if(days.optString(n).equals(today))return true;
        return false;
    }
    Ledger.Item toggleStep(long id,long version,int index)throws JSONException{
        Ledger.Item item=db.get(id);
        if(item==null||!"checklist".equals(item.kind)||item.version!=version)return null;
        JSONObject fields=object(item.metadata);
        JSONArray checks=fields.optJSONArray("checks");
        JSONObject step=checks==null?null:checks.optJSONObject(index);
        if(step==null)return null;
        step.put("done",!step.optBoolean("done"));
        item.metadata=fields.toString();
        db.save(item);
        return item;
    }
    Ledger.Item toggle(long id)throws Exception{
        Ledger.Item i=db.get(id);if(i==null)return null;
        if(i.kind.equals("habit")){
            JSONObject m=object(i.metadata);JSONArray days=m.optJSONArray("logs");if(days==null)days=new JSONArray();
            String today=LocalDate.now().toString();boolean has=false;
            for(int j=0;j<days.length();j++)if(days.optString(j).equals(today)){days.remove(j);has=true;break;}
            if(!has)days.put(today);i.metadata=m.put("logs",days).toString();
        }else i.done=!i.done;
        db.save(i);Bells.sync(app,i);return i;
    }
    void snooze(long id,int minutes)throws Exception{
        Ledger.Item i=db.get(id);if(i==null||i.done)return;i.due=System.currentTimeMillis()+minutes*60000L;
        db.save(i);Bells.sync(app,i);
    }
}
