package app.shiyu.journal

import android.app.Application
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Bundle
import android.os.Process
import android.provider.OpenableColumns
import android.webkit.MimeTypeMap
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.viewModels
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.File
import java.util.UUID

class IncomingShareActivity : ComponentActivity() {
    private val model: IncomingShareModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(TextView(this).apply { text = "正在读取分享内容…"; setPadding(32, 24, 32, 24) })
        lifecycleScope.launch {
            try {
                val token = model.receive(intent).await()
                try { startActivity(Intent(this@IncomingShareActivity, Home::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                    .putExtra("incomingShare", token))
                } catch (e: RuntimeException) { model.discard(token); throw e }
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (error: Exception) {
                Toast.makeText(this@IncomingShareActivity, error.localizedMessage ?: "无法读取分享内容", Toast.LENGTH_LONG).show()
            }
            finish()
        }
    }
}

class IncomingShareModel(application: Application) : AndroidViewModel(application) {
    private var pending: Deferred<String>? = null

    fun receive(intent: Intent): Deferred<String> = pending ?: viewModelScope.async(Dispatchers.IO) {
        require(intent.action == Intent.ACTION_SEND) { "请选择分享文字或单张图片" }
        val context = getApplication<Application>()
        val type = intent.type.orEmpty().substringBefore(';').trim().lowercase(java.util.Locale.ROOT)
        val text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
            ?: intent.clipData?.takeIf { it.itemCount == 1 }?.getItemAt(0)?.text?.toString().orEmpty()
        require(text.length <= 100_000) { "分享文字最多 100,000 个字符，请分段发送" }
        val share = JSONObject().put("text", text).put("received", System.currentTimeMillis())
        if (type.startsWith("image/")) {
            @Suppress("DEPRECATION")
            val uri = intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
                ?: intent.clipData?.takeIf { it.itemCount == 1 }?.getItemAt(0)?.uri
                ?: throw IllegalArgumentException("分享内容缺少图片")
            copyImage(context, uri, share)
        } else {
            require(type == "text/plain" && text.isNotBlank()) { "分享内容没有文字" }
        }
        val token = UUID.randomUUID().toString()
        val saved = context.getSharedPreferences("incoming-shares", Context.MODE_PRIVATE)
            .edit().putString(token, share.toString()).commit()
        if (!saved) { discardSharedImage(context,share); error("无法暂存分享内容") }
        token
    }.also { pending = it }

    fun discard(token: String) {
        val context = getApplication<Application>()
        val inbox = context.getSharedPreferences("incoming-shares",Context.MODE_PRIVATE)
        val raw = inbox.getString(token,null) ?: return
        discardSharedImage(context,JSONObject(raw))
        inbox.edit().remove(token).apply()
    }

    private fun copyImage(context: Context, uri: Uri, share: JSONObject) {
        require(uri.scheme == "content" && uri.authority?.substringAfterLast('@') != context.packageName + ".files") { "请选择其他应用分享的图片" }
        require(context.checkUriPermission(uri, Process.myPid(), Process.myUid(), Intent.FLAG_GRANT_READ_URI_PERMISSION)
            == PackageManager.PERMISSION_GRANTED) { "来源应用没有授予图片读取权限" }
        val resolver = context.contentResolver
        val name = runCatching {
            resolver.query(uri,arrayOf(OpenableColumns.DISPLAY_NAME),null,null,null)?.use {
                if (it.moveToFirst()) it.getString(0) else null
            }
        }.getOrNull()
        val dir = File(context.filesDir, "shared-images")
        check(dir.isDirectory || dir.mkdirs()) { "无法暂存图片" }
        val tmp = File.createTempFile("incoming-", ".tmp", dir)
        try {
            requireNotNull(resolver.openInputStream(uri)).use { source ->
                tmp.outputStream().use { output ->
                    val buffer = ByteArray(32768)
                    var total = 0L
                    while (true) {
                        val bytes = source.read(buffer)
                        if (bytes < 0) break
                        total += bytes
                        require(total <= 32L * 1024 * 1024) { "单张分享图片须小于或等于 32 MB" }
                        output.write(buffer, 0, bytes)
                    }
                }
            }
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeFile(tmp.path, bounds)
            require(bounds.outWidth > 0 && bounds.outHeight > 0) { "无法识别分享的图片" }
            val mime = bounds.outMimeType ?: "image/png"
            val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime) ?: "img"
            val file = File(dir, UUID.randomUUID().toString() + "." + ext)
            check(tmp.renameTo(file)) { "无法保存分享图片" }
            try {
                val local = FileProvider.getUriForFile(context, context.packageName + ".files", file)
            share.put("uri", local.toString()).put("mime", mime).put("name", name?.takeIf { it.isNotBlank() } ?: "分享图片")
            } catch (e: Exception) { file.delete(); throw e }
        } finally {
            tmp.delete()
        }
    }
}

internal fun discardSharedImage(context: Context,share: JSONObject) {
    val uri = Uri.parse(share.optString("uri"))
    if (uri.scheme == "content" && uri.authority == context.packageName + ".files" &&
        uri.pathSegments.size == 2 && uri.pathSegments.first() == "shared_images") {
        runCatching { context.contentResolver.delete(uri,null,null) }
    }
}
