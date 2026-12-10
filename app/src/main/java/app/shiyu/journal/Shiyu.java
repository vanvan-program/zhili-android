package app.shiyu.journal;

import android.app.Application;
import android.database.sqlite.SQLiteDatabase;
import android.os.*;
import java.util.*;
import java.util.concurrent.*;
import java.net.SocketTimeoutException;
import org.json.*;

public class Shiyu extends app.shiyu.journal.ScheduleApplication {
    JournalTimetable timetable; Ledger db; Keys keys,vision; Organizer org;
    volatile Generation current;
    volatile boolean restoring;
    boolean transferRunning;
    final class Generation {
        final long turn;
        volatile String stage;
        private java.net.HttpURLConnection connection;
        private Future<?> future;
        Generation(long turn,String stage){this.turn=turn;this.stage=stage;}
        void phase(String value){
            if(current!=this)throw new CancellationException();
            if(value.equals(stage))return;
            stage=value;
            main.post(()->{if(current==this&&observer!=null)observer.run();});
        }
        void preview(String body){
            if(current!=this)throw new CancellationException();
            String text=ChatStream.preview(body);
            if(!text.isEmpty())main.post(()->{
                if(current==this && previewObserver!=null)previewObserver.accept(turn,text);
            });
        }
        synchronized void attach(java.net.HttpURLConnection http){
            if(current!=this)throw new CancellationException();
            connection=http;
        }
        synchronized void detach(){connection=null;}
        synchronized void stop(){
            if(future!=null)future.cancel(true);
            if(connection!=null){
                java.net.HttpURLConnection http=connection;
                new Thread(http::disconnect,"zhili-disconnect").start();
            }
        }
    }
    synchronized void cancel(long turn){
        Generation job=current;
        if(job==null||job.turn!=turn)return;
        db.status(turn,"已停止整理");current=null;job.stop();changed();
    }
    JournalUpdates updates;
    final ExecutorService composerWriter=Executors.newSingleThreadExecutor();
    final ExecutorService worker=Executors.newSingleThreadExecutor();
    final Handler main=new Handler(Looper.getMainLooper());
    Runnable observer;
    java.util.function.BiConsumer<Long,String> previewObserver;
    private int alarmAccess=-1;
    void refreshAlarms(){
        int access=(Bells.permitted(this)?1:0) | (Bells.precise(this)?2:0);
        if(access==alarmAccess)return;
        alarmAccess=access;
        if((access&1)!=0)Bells.restoreAsync(this);
    }
    @Override public void onCreate() {
        super.onCreate(); db=new Ledger(this); keys=new Keys(this);vision=new Keys(this,"vision");org=new Organizer(this);
        updates=new JournalUpdates(this);
        db.getWritableDatabase().execSQL("UPDATE msg SET state='上次整理被中断' WHERE state='pending'");
        Bells.channel(this); timetable=new JournalTimetable(this);
        try{JournalTransfer.finishPending(this);}
        catch(Exception e){android.util.Log.e("Zhili","换机恢复尚未完成",e);restoring=true;}
        worker.execute(this::cleanSharedImages);
        timetable.start();
        app.van.timetable.ai.NoticeAlarms.INSTANCE.onOpen(this);
    }
    private void cleanSharedImages(){
        long cutoff=System.currentTimeMillis()-7L*24*60*60*1000;
        java.io.File[] stale=getCacheDir().listFiles(f->f.isFile() && f.lastModified()<cutoff &&
            f.getName().matches("(?:zhili-(?:import|backup)-[A-Za-z0-9-]+[.]zip|migration-[A-Za-z0-9-]+[.]db(?:-wal|-shm|-journal)?)"));
        if(stale!=null)for(java.io.File f:stale)f.delete();
        java.io.File dir=new java.io.File(getFilesDir(),"shared-images");
        java.io.File[] files=dir.listFiles();
        if(files==null)files=new java.io.File[0];
        java.util.Set<String> keep=new java.util.HashSet<>();
        keep.add(db.composer().uri());
        android.content.SharedPreferences inbox=getSharedPreferences("incoming-shares",0);
        for(var entry:inbox.getAll().entrySet()){
            JSONObject share=Organizer.object(String.valueOf(entry.getValue()));
            if(share.optLong("received")<cutoff)inbox.edit().remove(entry.getKey()).apply();
            else keep.add(share.optString("uri"));
        }
        try(android.database.Cursor rows=db.getReadableDatabase().rawQuery("SELECT uri FROM attachment WHERE uri LIKE ?",new String[]{"content://"+getPackageName()+".files/shared_images/%"})){
            while(rows.moveToNext())keep.add(rows.getString(0));
        }
        for(java.io.File file:files){
            if(file.isFile() && file.lastModified()<cutoff &&
                !keep.contains(androidx.core.content.FileProvider.getUriForFile(this,getPackageName()+".files",file).toString()))file.delete();
        }
    }
    void changed(){ main.post(()->{if(observer!=null)observer.run();}); BoardWidget.refresh(this);}
    void send(String body,long retry,String uri,String mime,String name,boolean organize){
        send(body,retry,uri,mime,name,organize,false);
    }
    synchronized void send(String body,long retry,String uri,String mime,String name,boolean organize,boolean fromComposer) {
        if(restoring)throw new IllegalStateException("请先完成换机恢复");
        if(current!=null)throw new IllegalStateException("上一条消息仍在整理");
        final long turn;
        SQLiteDatabase sql=org.sql();
        sql.beginTransaction();
        try{
            turn=retry!=0?retry:db.beginTurn(body,organize && body.equals("请批量整理近期对话中尚未归档、尚未生成待确认卡的事项。"));
            db.status(turn,"pending");
            if(retry==0){
                if(fromComposer||!uri.isEmpty())db.setComposerFile("","","");
                if(fromComposer)db.setComposerText("",0);
            }
            if(!uri.isEmpty())sql.execSQL("INSERT OR REPLACE INTO attachment VALUES(?,?,?,?)",new Object[]{turn,uri,mime,name});
            sql.setTransactionSuccessful();
        }finally{sql.endTransaction();}
        boolean remote=keys.active();
        Generation job=new Generation(turn,"正在整理");
        current=job;
        job.future=worker.submit(()->{
            try {
                JSONArray files=org.rows("SELECT * FROM attachment WHERE message=?",""+turn);
                JSONArray pictures=null;String prompt=body;
                if(files.length()>0){job.phase("正在读取附件");JSONObject f=files.getJSONObject(0);
                    if(f.optString("uri").isEmpty())throw new IllegalArgumentException("请在新设备重新选择原附件后发送");
                    Media.Input data=Media.read(this,f.getString("uri"),f.getString("mime"),job);pictures=data.images();prompt+="\n"+data.text();}
                boolean visual=pictures!=null&&pictures.length()>0;
                if(visual&&!vision.active())throw new IllegalArgumentException("请先配置并启用视觉模型");
                job.phase(remote||visual?"正在等待模型回复":"正在本机整理");
                JSONObject options=org.options();
                String localAnswer=null;
                if(!organize && files.length()==0 && (ScheduleLanguage.INSTANCE.singleTimeQuestion(body) || PublicHolidays.INSTANCE.relevant(body))){
                    var rows=db.recentThrough(turn,1);
                    long at=rows.isEmpty()?System.currentTimeMillis():rows.get(0).at();
                    localAnswer=PublicHolidays.INSTANCE.localAnswer(body,java.time.Instant.ofEpochMilli(at).atZone(java.time.ZoneId.systemDefault()).toLocalDate());
                    if(localAnswer==null)localAnswer=timetable.localSectionAnswer(body,at);
                }
                Mind.Result result;
                if(localAnswer!=null)result=new Mind.Result(localAnswer,java.util.Collections.emptyList());
                else if(remote||visual)result=Mind.ask(visual?vision:keys,db,prompt,turn,options.optString("prompt","高效秘书"),
                        pictures,organize,job,options.optBoolean("modelSchedule")?timetable:null);
                else result=Pocket.capture(prompt,turn,db);
                synchronized(Shiyu.this){if(current==job)apply(turn,result);}
            } catch(Exception e) {
                String problem=e instanceof SocketTimeoutException?"接口响应超时":e instanceof java.io.IOException && e.getMessage()!=null && e.getMessage().matches(".*(接口|密钥|权限|请求受限).*")?e.getMessage():"无法连接模型，请检查网络与接口设置";
                if(e instanceof IllegalArgumentException && e.getMessage()!=null)problem=e.getMessage();
                synchronized(Shiyu.this){if(current==job)fail(turn,problem);}
            }
        });
        changed();
    }
    private void fail(long turn,String reason){db.status(turn,reason);current=null;changed();}
    private void apply(long turn,Mind.Result result) {
        SQLiteDatabase sql=db.getWritableDatabase();
        try {
            sql.beginTransaction();
            try {
                long replyId=db.message(db.sessionOf(turn),"assistant",result.reply(),"ok");
                if(result.archiveMatches()!=null){
                    sql.execSQL("UPDATE msg SET archive_turn=? WHERE id=?",new Object[]{turn,replyId});
                    for(long id:result.archiveMatches())
                        sql.execSQL("INSERT INTO message_item SELECT ?,id FROM item WHERE id=?",new Object[]{replyId,id});
                }
                JournalCategories categories=result.items().isEmpty()?null:new JournalCategories(db);
                for(Ledger.Item i:result.items()){
                    i.category=categories.choose(i);
                    org.propose(replyId,turn,i);
                }
                db.status(turn,"ok");
                sql.setTransactionSuccessful();
            } finally {sql.endTransaction();}
        } catch(Exception e) {fail(turn,"整理卡保存失败，请重试");return;}
        current=null; changed();
    }
}
