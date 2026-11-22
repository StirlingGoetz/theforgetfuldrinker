package expo.modules.project015backuptree

import android.content.ContentResolver

/** RED declaration only. The admitted ContentResolver/DocumentsContract binding is not implemented. */
object StrictTreeQuery {
  @Suppress("UNUSED_PARAMETER")
  fun listChildrenStrict(resolver: ContentResolver, grant: String): Map<String, Any> =
    throw UnsupportedOperationException("R1-ATDD: strict Android query binding pending")
}
