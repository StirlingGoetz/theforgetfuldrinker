package expo.modules.project015backuptree

/** Production seam declarations only. No retention, traversal, extras decoding or ownership algorithm. */
interface StrictExtras {
  fun containsKey(key: String): Boolean
  fun get(key: String): Any?
}

interface StrictCursor {
  fun getColumnIndexOrThrow(name: String): Int
  fun getType(index: Int): Int
  fun getString(index: Int): String?
  fun getExtras(): StrictExtras?
  fun moveToNext(): Boolean
}

data class StrictChild(
  val documentId: String,
  val name: String,
  val mimeType: String,
  val kind: String,
  val uri: String
)

/** The observer receives immutable scalar/map snapshots, never a live Bundle or cursor. */
data class StrictObservation(
  val callId: String,
  val parentCallId: String,
  val op: String,
  val phase: String,
  val datum: Map<String, Any?>,
  val error: Throwable? = null
)

object StrictTreeQueryCore {
  @Suppress("UNUSED_PARAMETER")
  fun <C : Any> enumerate(
    openRaw: () -> C?,
    closeRaw: (C) -> Unit,
    adaptCursor: (C) -> StrictCursor,
    uriForId: (String) -> String,
    interrupt: () -> Boolean = { Thread.currentThread().isInterrupted },
    observer: ((StrictObservation) -> Unit)? = null
  ): List<StrictChild> =
    throw UnsupportedOperationException("R1-ATDD: production strict query core pending")
}
