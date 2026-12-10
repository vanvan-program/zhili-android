package app.van.timetable.system

import app.van.timetable.domain.ApkAsset
import java.io.File
import java.io.IOException
import java.net.URL
import javax.net.ssl.HttpsURLConnection
import org.junit.Assert.*
import org.junit.Test

class ApkTransferTest {
    private val asset=ApkAsset("a.apk","https://example.org/a","ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",3)
    private fun response(url:URL,status:Int,body:String,headers:Map<String,String>)=object:HttpsURLConnection(url){
        override fun connect() {}
        override fun disconnect() {}
        override fun usingProxy()=false
        override fun getCipherSuite()="TLS"
        override fun getLocalCertificates()=null
        override fun getServerCertificates()=null
        override fun getResponseCode()=status
        override fun getHeaderField(name:String?)=headers[name]
        override fun getContentLengthLong()=body.length.toLong()
        override fun getInputStream()=body.byteInputStream()
    }
    @Test fun resumesAcrossHttpsRedirectAndChecksDigest(){
        val file=File.createTempFile("apk-test-",".part")
        try {
            file.writeText("a")
            val requests=mutableListOf<HttpsURLConnection>()
            val resumed=transferApk(asset.url,asset,"1.4",file,false,open={url->
                val conn=if(requests.isEmpty())response(url,302,"",mapOf("Location" to "/next"))
                    else response(url,206,"bc",mapOf("Content-Range" to "bytes 1-2/3"))
                requests+=conn;conn
            }){_,_->}
            assertTrue(resumed);assertTrue(requests.all { it.getRequestProperty("Range")=="bytes=1-" })
            assertTrue(UpdateInstaller.matchesAsset(file,asset))
            file.writeText("abd");assertFalse(UpdateInstaller.matchesAsset(file,asset))
        } finally { file.delete() }
    }
    @Test fun rejectsDowngradeBeforeOpeningRedirect(){
        val file=File.createTempFile("apk-test-",".part")
        try {
            var opened=0
            assertThrows(IOException::class.java){
                transferApk(asset.url,asset,"1.4",file,false,open={url->
                    opened++;response(url,302,"",mapOf("Location" to "http://example.org/a"))
                }){_,_->}
            }
            assertEquals(1,opened)
        } finally { file.delete() }
    }
}
