package app.shiyu.journal;

import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.os.CancellationSignal;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;

final class ArchivePage {
    static final int SIZE=40;
    private static String tagKey(String tag){
        return "|"+Base64.encodeToString(tag.getBytes(StandardCharsets.UTF_8),Base64.NO_WRAP)+"|";
    }
    static String checklistText(JSONObject metadata){
        JSONArray checks=metadata.optJSONArray("checks");
        if(checks==null)return "";
        StringJoiner lines=new StringJoiner("\n");
        for(int index=0;index<checks.length();index++){
            JSONObject check=checks.optJSONObject(index);
            if(check!=null)lines.add(check.optString("text"));
        }
        return lines.toString();
    }
    static void index(ContentValues v,String kind,String title,String detail,String category,String metadata){
        StringBuilder words=new StringBuilder(title).append(' ').append(detail).append(' ').append(category);
        StringBuilder keys=new StringBuilder();
        JSONObject fields=Organizer.object(metadata);
        JSONArray tags=fields.optJSONArray("tags");
        if(tags!=null)for(int n=0;n<tags.length();n++){
            String tag=tags.optString(n);
            words.append(' ').append(tag);keys.append(tagKey(tag));
        }
        if("checklist".equals(kind))words.append('\n').append(checklistText(fields));
        v.put("search_text",words.toString().toLowerCase(Locale.ROOT));
        v.put("tag_keys",keys.toString());
    }
    static void reindex(SQLiteDatabase db,String selection,String[] args){
        try(Cursor rows=db.query("item",new String[]{"id","title","detail","category","metadata","kind"},selection,args,null,null,"id")){
            while(rows.moveToNext()){
                ContentValues v=new ContentValues();
                index(v,rows.getString(5),rows.getString(1),rows.getString(2),rows.getString(3),rows.getString(4));
                db.update("item",v,"id=?",new String[]{rows.getString(0)});
            }
        }
    }
    static JSONObject read(Ledger ledger,JSONObject p)throws JSONException{
        return read(ledger,p,null);
    }
    static JSONObject read(Ledger ledger,JSONObject p,CancellationSignal cancellation)throws JSONException{
        StringBuilder sql=new StringBuilder("SELECT "+Ledger.ITEM_FIELDS+",(SELECT value FROM archive_revision) AS rev FROM item WHERE 1");
        List<String> args=new ArrayList<>();
        for(String field:new String[]{"category","kind"})if(!p.optString(field).isEmpty()){
            sql.append(" AND ").append(field).append("=?");args.add(p.getString(field));
        }
        if(!p.optString("tag").isEmpty()){sql.append(" AND instr(tag_keys,?)>0");args.add(tagKey(p.getString("tag")));}
        if(!p.optString("query").isEmpty()){sql.append(" AND instr(search_text,?)>0");args.add(p.getString("query").toLowerCase(Locale.ROOT));}
        if(p.has("before")){sql.append(" AND id<?");args.add(Long.toString(p.getLong("before")));}
        sql.append(" ORDER BY id DESC LIMIT ").append(SIZE+1);
        JSONArray items=new JSONArray();
        try(Cursor c=ledger.getReadableDatabase().rawQuery(sql.toString(),args.toArray(new String[0]),cancellation)){
            long revision=c.moveToFirst()?c.getLong(c.getColumnIndexOrThrow("rev")):
                android.database.DatabaseUtils.longForQuery(ledger.getReadableDatabase(),"SELECT value FROM archive_revision",null);
            if(revision!=p.optLong("revision",revision))return new JSONObject().put("stale",true);
            c.moveToPosition(-1);
            while(items.length()<SIZE&&c.moveToNext()){
                if(cancellation!=null)cancellation.throwIfCanceled();
                items.put(Organizer.json(new Ledger.Item(c)));
            }
            return new JSONObject().put("items",items).put("more",c.moveToNext());
        }
    }
}
