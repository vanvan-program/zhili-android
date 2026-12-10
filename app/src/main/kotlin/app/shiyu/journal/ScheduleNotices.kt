package app.shiyu.journal

import android.content.Context
import app.van.timetable.ai.NoticeAlarm
import java.time.Instant
import java.time.ZoneId

internal fun scheduleZone(id: String): ZoneId = try { ZoneId.of(id) } catch (_: java.time.DateTimeException) { ZoneId.systemDefault() }

/** Course assistant confirmations use the same archive, editor and notification as a chat draft. */
internal object ScheduleNotices {
    fun save(context: Context, notice: NoticeAlarm, migrating: Boolean = false) {
        val app = context.applicationContext as Shiyu
        val sql = app.db.writableDatabase
        val item: Ledger.Item
        sql.beginTransaction()
        try {
            val existing = sql.rawQuery("SELECT item_id FROM course_notice WHERE id=?", arrayOf(notice.id)).use {
                if (it.moveToFirst()) app.db.get(it.getLong(0)) else null
            }
            if (migrating && existing != null) return
            item = existing ?: Ledger.Item()
            item.title = notice.title
            item.detail = notice.details
            item.kind = if (notice.kind == "考试") "event" else "task"
            if (existing == null) item.category = "学习/课程"
            item.due = notice.at
            val meta = Organizer.`object`(item.metadata)
            for (key in listOf("startAt","endAt","planDate")) meta.remove(key)
            meta.put("location",notice.place)
            if (notice.dateOnly.isNotEmpty()) meta.put("planDate",notice.dateOnly)
            else meta.put(if (item.kind == "event") "startAt" else "endAt",
                Instant.ofEpochMilli(notice.due).atZone(scheduleZone(notice.zone)).toLocalDateTime().toString())
            item.metadata = meta.toString()
            app.db.save(item)
            if (existing == null) sql.execSQL("INSERT INTO course_notice VALUES(?,?)", arrayOf<Any>(notice.id,item.id))
            sql.setTransactionSuccessful()
        } finally {
            sql.endTransaction()
        }
        Bells.sync(app,item)
        app.main.post { app.changed() }
    }
}
