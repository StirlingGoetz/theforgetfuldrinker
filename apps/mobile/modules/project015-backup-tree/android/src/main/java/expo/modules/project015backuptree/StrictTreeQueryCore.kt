package expo.modules.project015backuptree

import java.util.Collections
import java.util.concurrent.atomic.AtomicLong

/** Raw primitives only: resource ownership and validation belong to the core below. */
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
  val error: Throwable? = null,
  val cursorId: String? = null,
  val rowIndex: Int? = null
)

object StrictTreeQueryCore {
  private val sequence = AtomicLong()
  private val columns = listOf("document_id", "_display_name", "mime_type")

  fun <C : Any> enumerate(
    openRaw: () -> C?,
    closeRaw: (C) -> Unit,
    adaptCursor: (C) -> StrictCursor,
    uriForId: (String) -> String,
    interrupt: () -> Boolean = { Thread.currentThread().isInterrupted },
    observer: ((StrictObservation) -> Unit)? = null
  ): List<StrictChild> {
    val capture = Capture(observer, "enumeration-${sequence.incrementAndGet()}")
    fun checkInterrupt() {
      if (interrupt()) throw InterruptedException("Strict tree query interrupted")
    }
    checkInterrupt()
    var primary: Throwable? = null
    val children = mutableListOf<StrictChild>()
    // There must be no fallible adapter/observer work between acquisition and finally.
    val raw = openRaw() ?: throw IllegalStateException("Tree query returned no cursor")
    try {
      capture.cursorId = "${capture.root}-cursor"
      val cursor = adaptCursor(raw)
      val indices = capture.operation("cursor-columns", {
        mapOf("kind" to "cursor-columns", "names" to columns, "indices" to null)
      }) { parent ->
        columns.map { column ->
          capture.field(parent, column, null, "getColumnIndexOrThrow") {
            cursor.getColumnIndexOrThrow(column)
          }.also { require(it >= 0) { "Required cursor column missing" } }
        }.also { capture.result = mapOf("kind" to "cursor-columns", "names" to columns, "indices" to it) }
      }
      readExtras(cursor, "before", capture)
      while (true) {
        checkInterrupt()
        val hasNext = capture.operation("cursor-move", {
          mapOf("kind" to "cursor-move", "hasNext" to null)
        }) {
          cursor.moveToNext().also {
            capture.result = mapOf("kind" to "cursor-move", "hasNext" to it)
          }
        }
        if (!hasNext) break
        checkInterrupt()
        capture.rowIndex = children.size
        val child = capture.operation("cursor-row", {
          mapOf("kind" to "cursor-row", "fieldTypes" to null, "rawStrings" to null, "row" to null)
        }) { parent ->
          val values = columns.mapIndexed { slot, column ->
            val index = indices[slot]
            val type = capture.field(parent, column, index, "getType") { cursor.getType(index) }
            require(type == 3) { "Required document metadata is not a string" }
            val value = capture.field(parent, column, index, "getString") { cursor.getString(index) }
            require(!value.isNullOrBlank()) { "Required document metadata unavailable" }
            value
          }
          val uri = uriForId(values[0])
          require(uri.isNotBlank()) { "Document URI unavailable" }
          StrictChild(values[0], values[1], values[2],
            if (values[2] == "vnd.android.document/directory") "directory" else "file", uri)
            .also { capture.result = mapOf("kind" to "cursor-row", "fieldTypes" to listOf(3, 3, 3),
              "rawStrings" to values, "row" to mapOf("documentId" to it.documentId,
                "name" to it.name, "mimeType" to it.mimeType, "kind" to it.kind, "uri" to it.uri)) }
        }
        children.add(child)
        capture.rowIndex = null
      }
      readExtras(cursor, "after", capture)
    } catch (error: Throwable) {
      primary = error
      throw error
    } finally {
      capture.rowIndex = null
      // A failing observer must never prevent the actual close attempt.
      var closeError: Throwable? = null
      fun closeFailure(error: Throwable) {
        val earlier = closeError
        if (earlier == null) closeError = error else suppress(earlier, error)
      }
      val closeId = capture.nextId()
      val datum = mapOf("kind" to "cursor-close", "outcome" to "attempt")
      try { capture.emit(closeId, capture.root, "cursor-close", "enter", datum) }
      catch (error: Throwable) { closeFailure(error) }
      var closed = false
      try {
        closeRaw(raw)
        closed = true
      } catch (error: Throwable) {
        closeFailure(error)
        try { capture.emit(closeId, capture.root, "cursor-close", "throw", mapOf("kind" to "cursor-close", "outcome" to "threw"), error) }
        catch (observationError: Throwable) { closeFailure(observationError) }
      }
      if (closed) {
        try { capture.emit(closeId, capture.root, "cursor-close", "return", mapOf("kind" to "cursor-close", "outcome" to "returned")) }
        catch (observationError: Throwable) { closeFailure(observationError) }
      }
      closeError?.let { if (primary == null) throw it else suppress(primary, it) }
    }
    checkInterrupt()
    return children.toList()
  }

  private fun readExtras(cursor: StrictCursor, point: String, capture: Capture) {
    fun unknown(present: Boolean? = null) = mapOf("present" to present, "rawType" to "unavailable", "value" to null)
    val slots = linkedMapOf<String, Map<String, Any?>>(
      "loading" to unknown(), "error" to unknown(), "info" to unknown())
    var available: Boolean? = null
    fun snapshot(): Map<String, Any?> = mapOf("kind" to "cursor-extras", "point" to point,
      "bundleAvailable" to available, "loading" to slots["loading"],
      "error" to slots["error"], "info" to slots["info"])
    capture.operation("cursor-extras", ::snapshot) { parent ->
      val extras = cursor.getExtras()
      available = extras != null
      requireNotNull(extras) { "Cursor extras unavailable" }
      for (key in slots.keys) {
        fun primitive(method: String, body: () -> Any?): Any? = capture.operation("cursor-extra-field", {
          mapOf("kind" to "cursor-extra-field", "key" to key,
            "method" to method) + slots.getValue(key)
        }, parent) {
          val value = body()
          capture.result = mapOf("kind" to "cursor-extra-field",
            "key" to key, "method" to method) + slots.getValue(key)
          value
        }
        val present = primitive("containsKey") {
          extras.containsKey(key).also { found ->
            slots[key] = if (found) unknown(true) else mapOf("present" to false, "rawType" to "absent", "value" to null)
          }
        } as Boolean
        if (present) primitive("get") {
          extras.get(key).also { value ->
            val type = when (value) { null -> "null"; is Boolean -> "boolean"; is String -> "string"; else -> "other" }
            slots[key] = mapOf("present" to true, "rawType" to type,
              "value" to if (value is Boolean || value is String) value else null)
          }
        }
      }
      val loading = slots.getValue("loading")
      require(loading["present"] == false || (loading["rawType"] == "boolean" && loading["value"] == false)) {
        "Provider inventory is loading or uncertain"
      }
      require(slots.getValue("error")["present"] == false && slots.getValue("info")["present"] == false) {
        "Provider inventory reports error or unavailable documents"
      }
    }
  }

  private fun suppress(primary: Throwable, secondary: Throwable) {
    if (primary !== secondary) primary.addSuppressed(secondary)
  }

  /** Each event owns a fresh map; partial extras knowledge survives a failing primitive. */
  private class Capture(val observer: ((StrictObservation) -> Unit)?, val root: String) {
    private var ordinal = 0
    var result: Map<String, Any?>? = null
    var cursorId: String? = null
    var rowIndex: Int? = null
    fun nextId() = "$root-${++ordinal}"
    fun emit(id: String, parent: String, op: String, phase: String, datum: Map<String, Any?>, error: Throwable? = null) {
      @Suppress("UNCHECKED_CAST")
      observer?.invoke(StrictObservation(id, parent, op, phase, freeze(datum) as Map<String, Any?>,
        error, cursorId, rowIndex))
    }
    private fun freeze(value: Any?): Any? = when (value) {
      is Map<*, *> -> Collections.unmodifiableMap(value.mapValues { freeze(it.value) })
      is List<*> -> Collections.unmodifiableList(value.map { freeze(it) })
      else -> value
    }
    fun <T> operation(op: String, datum: () -> Map<String, Any?>, parent: String = root, body: (String) -> T): T {
      val id = nextId()
      emit(id, parent, op, "enter", datum())
      val outer = result
      result = null
      try {
        val value = body(id)
        emit(id, parent, op, "return", result ?: datum())
        return value
      } catch (error: Throwable) {
        try { emit(id, parent, op, "throw", datum(), error) }
        catch (observationError: Throwable) { suppress(error, observationError) }
        throw error
      } finally { result = outer }
    }
    fun <T> field(parent: String, column: String, index: Int?, method: String, body: () -> T): T =
      operation("cursor-field", {
        mapOf("kind" to "cursor-field", "column" to column, "columnIndex" to index,
          "method" to method, "returned" to null)
      }, parent) {
        body().also { result = mapOf("kind" to "cursor-field", "column" to column,
          "columnIndex" to index, "method" to method, "returned" to it) }
      }
  }
}
