package app.van.timetable.domain

import org.junit.Assert.*
import org.junit.Test

class UpdateCheckTest {
    @Test fun normalizeVersionAcceptsReleaseTags() {
        assertEquals("0.3.3", UpdateCheck.normalizeVersion("v0.3.3"))
        assertEquals("0.3.3", UpdateCheck.normalizeVersion(" V0.3.3 "))
        assertEquals("0.3.3", UpdateCheck.normalizeVersion("0.3.3-beta.1"))
        assertEquals("0.3.3", UpdateCheck.normalizeVersion("0.3.3+build.7"))
        assertEquals("1", UpdateCheck.normalizeVersion("1"))
        assertEquals("0.3", UpdateCheck.normalizeVersion("0.3"))
    }

    @Test fun normalizeVersionRejectsUnknownText() {
        assertNull(UpdateCheck.normalizeVersion(""))
        assertNull(UpdateCheck.normalizeVersion("release-0.3.3"))
        assertNull(UpdateCheck.normalizeVersion("0.3."))
        assertNull(UpdateCheck.normalizeVersion("0..3"))
        assertNull(UpdateCheck.normalizeVersion("0.3.abc"))
    }

    @Test fun isNewerComparesNumericPartsNotText() {
        assertTrue(UpdateCheck.isNewer("0.3.3", "0.3.2"))
        assertTrue(UpdateCheck.isNewer("0.3.10", "0.3.9"))
        assertTrue(UpdateCheck.isNewer("0.4", "0.3.9"))
        assertTrue(UpdateCheck.isNewer("0.3.2.1", "0.3.2"))
        assertTrue(UpdateCheck.isNewer("v0.3.3", "0.3.2"))
        assertFalse(UpdateCheck.isNewer("0.3.2", "0.3.2"))
        assertTrue(UpdateCheck.isNewer("0.2.10", "0.2.9"))
        assertFalse(UpdateCheck.isNewer("0.3.2", "0.3.3"))
    }

    @Test fun isNewerDoesNotGuessWhenVersionMissing() {
        assertFalse(UpdateCheck.isNewer("nightly", "0.3.2"))
        assertFalse(UpdateCheck.isNewer("0.3.3", ""))
        assertFalse(UpdateCheck.isNewer("", ""))
    }

    @Test fun htmlToTextKeepsHeadingsListsAndDecodedCharacters() {        val text =
            UpdateCheck.htmlToText(
                "<h2>下载与兼容性</h2><p>手机安装 &lt;code&gt;van-schedule-0.3.3-arm64.apk&lt;/code&gt;，仅支持 ARM64。</p>" +
                    "<ul><li>包名保持一致</li><li>签名不一致时需卸载重装</li></ul>" +
                    "<script>alert(1)</script>"
            )
        assertEquals(
            listOf(
                "## 下载与兼容性",
                "手机安装 van-schedule-0.3.3-arm64.apk，仅支持 ARM64。",
                "• 包名保持一致",
                "• 签名不一致时需卸载重装",
            ),
            text.lines(),
        )
    }

    @Test fun decodeEntitiesHandlesNamedAndNumericCodes() {
        assertEquals("<b>&“引号”</b>", UpdateCheck.decodeEntities("&lt;b&gt;&amp;“引号”&lt;/b&gt;"))
        assertEquals("A B", UpdateCheck.decodeEntities("A&#32;B"))
        assertEquals("课", UpdateCheck.decodeEntities("&#35838;"))
        assertEquals("课", UpdateCheck.decodeEntities("&#x8BFE;"))
        assertEquals("&unknown;", UpdateCheck.decodeEntities("&unknown;"))
    }
}