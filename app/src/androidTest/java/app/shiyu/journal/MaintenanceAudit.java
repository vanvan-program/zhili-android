package app.shiyu.journal;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.net.Uri;
import android.os.SystemClock;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Arrays;

public final class MaintenanceAudit implements AutoCloseable {
    private final Home home;
    private final String prefix="分页验收"+System.nanoTime()+"/";
    public MaintenanceAudit(Home home){this.home=home;}
    public long seedMessages(){
        var change=new Intent(Intent.ACTION_TIMEZONE_CHANGED).setPackage(home.getPackageName());
        if(home.getPackageManager().queryBroadcastReceivers(change,0).stream().noneMatch(
                receiver->receiver.activityInfo.name.equals("app.van.timetable.ai.NoticeAlarmReceiver")))
            throw new AssertionError("Legacy timetable reminder missing timezone broadcast");
        var sql=home.app.org.sql();
        if(!sql.isWriteAheadLoggingEnabled())throw new AssertionError("WAL inactive");
        long first;
        sql.beginTransaction();
        try{
            first=home.app.db.message("user",prefix+"0","ok");
            for(int i=1;i<118;i++)home.app.db.message("user",prefix+i,"ok");
            sql.setTransactionSuccessful();
        }finally{sql.endTransaction();}
        return first;
    }
    public void finishExport(Instrumentation test,Home recreated)throws Exception{
        File dest=File.createTempFile("checked-archive-",".md",home.getCacheDir());
        try{
            test.runOnMainSync(()->recreated.onActivityResult(5,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(dest))));
            byte[] expected="归档测试数据".repeat(120000).getBytes(StandardCharsets.UTF_8);
            long until=SystemClock.elapsedRealtime()+8000;
            while(dest.length()!=expected.length && SystemClock.elapsedRealtime()<until)SystemClock.sleep(50);
            if(!Arrays.equals(expected,Files.readAllBytes(dest.toPath())))throw new AssertionError("export contents differ after recreation");
        }finally{dest.delete();}
    }
    public static void verifyUpdateRecovery(Instrumentation test,Home home)throws Exception{
        var prefs=home.getSharedPreferences("update-sources",0);
        final JournalUpdates[] updates=new JournalUpdates[1];
        var phase=new java.util.concurrent.atomic.AtomicReference<String>();
        prefs.edit().putString("pending","{\"version\":\"888.1\"}").commit();
        test.runOnMainSync(()->phase.set(new JournalUpdates(home.getApplicationContext()).snapshot().optString("phase")));
        if(!"idle".equals(phase.get())||prefs.contains("pending"))throw new AssertionError("damaged cache did not self-heal");
        var record=new org.json.JSONObject().put("version","888.1").put("name","zhili-888.1.apk")
            .put("url","https://github.com/vanvan-program/zhili-android/releases/download/v888.1/zhili-888.1.apk")
            .put("digest","ab".repeat(32)).put("size",12).put("step","queued");
        prefs.edit().putString("pending",record.toString()).commit();
        test.runOnMainSync(()->{
            updates[0]=new JournalUpdates(home.getApplicationContext());
            phase.set(updates[0].snapshot().optString("phase"));
        });
        if(!"verifying".equals(phase.get()))throw new AssertionError("unverified pending state");
        long until=SystemClock.elapsedRealtime()+8000;
        do{
            test.runOnMainSync(()->phase.set(updates[0].snapshot().optString("phase")));
            if("available".equals(phase.get())&&!prefs.contains("pending"))return;
            SystemClock.sleep(25);
        }while(SystemClock.elapsedRealtime()<until);
        throw new AssertionError("missing cache did not return to download");
    }
    public static void verifyRestoreRollback(Home home)throws Exception{
        Shiyu app=home.app;
        File file=File.createTempFile("rollback-audit-",".zip",app.getCacheDir());
        var sql=app.org.sql();
        long count=app.db.countItems();
        if(count==0)throw new AssertionError("rollback fixture missing");
        long revision=android.database.DatabaseUtils.longForQuery(sql,"SELECT value FROM archive_revision",null);
        try{
            JournalTransfer.write(app,file);
            try(var backup=new JournalTransfer.Prepared(app,file)){
                sql.execSQL("CREATE TRIGGER audit_fail_restore BEFORE INSERT ON item BEGIN SELECT RAISE(ABORT,'audit restore'); END");
                try{
                    JournalTransfer.restore(app,file,backup);
                    throw new AssertionError("injected restore error was ignored");
                }catch(android.database.sqlite.SQLiteException expected){
                    if(!expected.getMessage().contains("audit restore"))throw expected;
                }finally{sql.execSQL("DROP TRIGGER audit_fail_restore");}
            }
            if(app.db.countItems()!=count || android.database.DatabaseUtils.longForQuery(sql,"SELECT value FROM archive_revision",null)!=revision ||
                app.restoring || android.database.DatabaseUtils.queryNumEntries(sql,"transfer_pending")!=0)
                throw new AssertionError("failed restore changed the destination");
        }finally{file.delete();}
    }
    @Override public void close(){home.app.org.sql().delete("msg","body LIKE ?",new String[]{prefix+"%"});}
}
