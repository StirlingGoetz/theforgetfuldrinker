package expo.modules.project015backuptree

import android.content.ContentResolver
import android.database.Cursor
import android.net.Uri
import android.provider.DocumentsContract

/** Read-only Android binding. Only opaque provider IDs construct document URIs. */
object StrictTreeQuery {
  fun listChildrenStrict(resolver: ContentResolver, grant: String): Map<String, Any> {
    if (Thread.currentThread().isInterrupted) throw InterruptedException("Strict tree query interrupted")
    val tree = Uri.parse(grant)
    require(tree.scheme == ContentResolver.SCHEME_CONTENT && !tree.authority.isNullOrBlank() &&
      DocumentsContract.isTreeUri(tree)) { "An Android content tree grant is required" }
    val treeId = DocumentsContract.getTreeDocumentId(tree)
    require(!treeId.isNullOrBlank()) { "Tree document ID unavailable" }
    val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(tree, treeId)
    val children = StrictTreeQueryCore.enumerate(
      openRaw = { resolver.query(childrenUri, arrayOf(
        DocumentsContract.Document.COLUMN_DOCUMENT_ID,
        DocumentsContract.Document.COLUMN_DISPLAY_NAME,
        DocumentsContract.Document.COLUMN_MIME_TYPE), null, null, null) },
      closeRaw = { it.close() },
      adaptCursor = { AndroidCursor(it) },
      uriForId = { DocumentsContract.buildDocumentUriUsingTree(tree, it).toString() }
    )
    val inventory = mapOf("grant" to grant, "children" to children.map {
      mapOf("documentId" to it.documentId, "name" to it.name, "mimeType" to it.mimeType,
        "kind" to it.kind, "uri" to it.uri)
    })
    if (Thread.currentThread().isInterrupted) throw InterruptedException("Strict tree query interrupted")
    return inventory
  }

  private class AndroidCursor(private val cursor: Cursor) : StrictCursor {
    override fun getColumnIndexOrThrow(name: String) = cursor.getColumnIndexOrThrow(name)
    override fun getType(index: Int) = cursor.getType(index)
    override fun getString(index: Int) = cursor.getString(index)
    override fun moveToNext() = cursor.moveToNext()
    override fun getExtras(): StrictExtras? {
      val bundle = cursor.extras ?: return null
      return object : StrictExtras {
        override fun containsKey(key: String) = bundle.containsKey(androidKey(key))
        @Suppress("DEPRECATION")
        override fun get(key: String): Any? = bundle.get(androidKey(key))
      }
    }
    private fun androidKey(key: String): String = when (key) {
      "loading" -> DocumentsContract.EXTRA_LOADING
      "error" -> DocumentsContract.EXTRA_ERROR
      "info" -> DocumentsContract.EXTRA_INFO
      else -> throw IllegalArgumentException("Unknown inventory extra")
    }
  }
}
