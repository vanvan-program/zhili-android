package app.shiyu.journal;

import org.json.*;
import java.io.*;
import java.util.function.Consumer;
import java.util.regex.Pattern;

final class ChatStream {
    private static final int LIMIT=1024*1024;
    private static final Pattern REPLY=Pattern.compile("^\\s*\\{\\s*\"reply\"\\s*:\\s*\"");
    // Show only visible reply text. Structured cards are applied after a complete response.
    static String preview(String body){
        String text=ArrangementReply.visible(body);
        if(text.isEmpty()||text.startsWith("<")||text.startsWith("[")||text.startsWith("~~~")||text.startsWith("```"))return "";
        if(!text.startsWith("{"))return Mind.clip(text,12000);
        var match=REPLY.matcher(text);
        if(!match.find())return "";
        StringBuilder out=new StringBuilder();
        for(int i=match.end();i<text.length()&&out.length()<12000;i++){
            char c=text.charAt(i);
            if(c=='"')break;
            if(c=='\\'){
                if(++i>=text.length())break;
                c=text.charAt(i);
                if(c=='u'){
                    if(i+4>=text.length())break;
                    try{c=(char)Integer.parseInt(text.substring(i+1,i+5),16);}
                    catch(NumberFormatException invalid){break;}
                    i+=4;
                }else c=switch(c){case 'n'->'\n';case 'r'->'\r';case 't'->'\t';case 'b'->'\b';case 'f'->'\f';default->c;};
            }
            out.append(c);
        }
        return out.toString();
    }
    static JSONObject read(Reader input,Consumer<String> preview)throws Exception{
        StringBuilder body=new StringBuilder(),line=new StringBuilder(),data=new StringBuilder();
        BufferedReader reader=new BufferedReader(input);
        boolean finished=false;
        int size=0;
        long last=0;
        while(true){
            int c=reader.read();
            if(++size>LIMIT)throw new IOException("接口回复过长");
            if(c>=0&&c!='\n'){if(c!='\r')line.append((char)c);continue;}
            if(line.length()>0){
                String field=line.toString();line.setLength(0);
                if(field.startsWith("data:"))data.append(field.substring(5).trim()).append('\n');
                if(c>=0)continue;
            }
            if(data.length()>0){
                String payload=data.toString().trim();data.setLength(0);
                if("[DONE]".equals(payload)){finished=true;break;}
                JSONObject event=new JSONObject(payload);
                if(event.has("error"))throw new IOException("接口中断了本次回复");
                JSONArray choices=event.optJSONArray("choices");
                JSONObject choice=choices==null?null:choices.optJSONObject(0);
                if(choice!=null){
                    String reason=choice.optString("finish_reason");
                    if("content_filter".equals(reason)||"length".equals(reason))throw new IOException("接口回复未完整生成");
                    if("stop".equals(reason))finished=true;
                    JSONObject delta=choice.optJSONObject("delta");
                    if(delta!=null && !delta.isNull("refusal"))throw new IOException("接口拒绝了本次请求");
                    if(delta!=null && delta.opt("content") instanceof String part && !part.isEmpty()){
                        body.append(part);
                        long now=System.nanoTime();
                        if(preview!=null&&now-last>=150_000_000L){preview.accept(body.toString());last=now;}
                    }
                }
            }
            if(c<0)break;
        }
        if(!finished||body.length()==0)throw new IOException("接口回复被中断，请重试");
        JSONObject message=new JSONObject().put("content",body.toString());
        return new JSONObject().put("choices",new JSONArray().put(new JSONObject().put("message",message)));
    }
}
