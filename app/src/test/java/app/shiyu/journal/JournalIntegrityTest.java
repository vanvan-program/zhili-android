package app.shiyu.journal;

import org.junit.Test;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.Map;
import java.util.zip.*;
import static org.junit.Assert.*;

public class JournalIntegrityTest {
    @Test public void checklistSearchUsesOnlyVisibleText()throws Exception{
        var item=new org.json.JSONObject("""
            {"checks":[{"id":"secret-id","text":"提交 A+B","done":true},null,
                       {"text":"记录温度","done":false},{"text":"记录温度","done":true}]}
            """);
        assertEquals("提交 A+B\n记录温度\n记录温度",ArchivePage.checklistText(item));
        assertEquals("",ArchivePage.checklistText(new org.json.JSONObject()));
    }
    @Test public void acceptsTextBeforePayloadAndIgnoresPrivateReasoning(){
        var parsed=ArrangementReply.decode("<think>internal</think>\n说明\n{\"reply\":\"你好\",\"items\":[]}",Map.of(),8);
        assertEquals("你好",parsed.result().reply());
        assertFalse(parsed.needsRepair());
        assertTrue(ArrangementReply.decode("{broken",Map.of(),8).needsRepair());
    }
    @Test public void streamRequiresCompletionAndDecodesOnlyReplyText()throws Exception{
        assertEquals("你\n好",ChatStream.preview("{\"reply\":\"\\u4f60\\n好\",\"items\":["));
        assertEquals("",ChatStream.preview("<think>hidden"));
        String event="data: {\"choices\":[{\"delta\":{\"content\":\"你好\"}}]}\n\n";
        assertThrows(IOException.class,()->ChatStream.read(new StringReader(event),null));
        assertEquals("你好",ChatStream.read(new StringReader(event+"data: [DONE]\n\n"),null)
            .getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content"));
    }
    @Test public void excessiveBackupFailsBeforeWritingAndBadHeaderIsRejected()throws Exception{
        var out=new ByteArrayOutputStream();
        assertThrows(IOException.class,()->JournalTransfer.copy(new ByteArrayInputStream(new byte[17]),out,16));
        assertEquals(0,out.size());
        File file=File.createTempFile("journal-test-",".zip");
        try{
            try(var zip=new ZipOutputStream(new FileOutputStream(file))){
                zip.putNextEntry(new ZipEntry("journal.jsonl"));zip.closeEntry();
                zip.putNextEntry(new ZipEntry("manifest.json"));
                zip.write("{\"format\":\"wrong\",\"version\":2}".getBytes(StandardCharsets.UTF_8));zip.closeEntry();
            }
            try(var zip=new ZipFile(file)){assertThrows(IOException.class,()->JournalTransfer.header(zip));}
        }finally{file.delete();}
    }
    @Test public void weekdayAlarmSkipsWeekendAndUsesLocalTimeAcrossDst()throws Exception{
        ZoneId zone=ZoneId.of("America/New_York");
        var item=new Ledger.Item();item.kind="habit";item.metadata="{\"frequency\":\"weekdays\",\"clock\":\"08:30\"}";
        long friday=ZonedDateTime.of(2026,3,6,9,0,0,0,zone).toInstant().toEpochMilli();
        Organizer.recurring(item,friday,zone,"2026-03-02");
        assertEquals(ZonedDateTime.of(2026,3,9,8,30,0,0,zone).toInstant().toEpochMilli(),item.due);
        item.done=true;Organizer.recurring(item,friday,zone,"");assertEquals(0,item.due);
    }
}
