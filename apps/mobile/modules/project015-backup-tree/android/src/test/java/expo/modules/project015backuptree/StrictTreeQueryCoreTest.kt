package expo.modules.project015backuptree

import org.junit.Assert.*
import org.junit.Test

/** Calls the PRODUCTION owner. Fakes expose primitives, not a second enumeration algorithm. */
class StrictTreeQueryCoreTest {
  private val columns = listOf("document_id", "_display_name", "mime_type")
  private val keys = listOf("loading", "error", "info")
  private val row = listOf("opaque:id/%2F", " untrimmed.json ", "application/json")

  private class Fixture : StrictCursor, StrictExtras {
    val initialInterrupt = Thread.currentThread().isInterrupted
    val producer = mutableListOf<String>()
    val observed = mutableListOf<StrictObservation>()
    var rows: List<List<String?>> = emptyList()
    var index = -1
    var extrasPoint = 0
    var closes = 0
    var opens = 0
    var fault: String? = null
    var failure: Throwable = IllegalStateException("actual-primitive-failure")
    var closeFailure: Throwable? = null
    var rawType = 3
    var missingColumn: String? = null
    var nullExtras = false
    val extras = mutableMapOf<String, Any?>()
    val extrasByPoint = mutableMapOf<Int, Map<String, Any?>>()
    private fun <T> primitive(site: String, body: () -> T): T {
      producer.add("$site:enter")
      if (fault == site) {
        producer.add("$site:throw")
        throw failure
      }
      val value = body()
      producer.add("$site:return:$value")
      return value
    }
    fun open(): Fixture? = primitive("query") { opens++; this }
    fun close() = primitive("close") { closes++; closeFailure?.let { throw it }; Unit }
    override fun getColumnIndexOrThrow(name: String): Int = primitive("column:$name") {
      if (name == missingColumn) throw IllegalArgumentException("missing:$name")
      listOf("document_id", "_display_name", "mime_type").indexOf(name)
    }
    override fun getType(index: Int): Int = primitive("type:$index") { rawType }
    override fun getString(index: Int): String? = primitive("string:$index") { rows[this.index][index] }
    override fun getExtras(): StrictExtras? = primitive("extras:${++extrasPoint}") {
      if (nullExtras) null else this
    }
    override fun containsKey(key: String): Boolean = primitive("contains:$extrasPoint:$key") {
      (extrasByPoint[extrasPoint] ?: extras).containsKey(key)
    }
    override fun get(key: String): Any? = primitive("get:$extrasPoint:$key") { (extrasByPoint[extrasPoint] ?: extras)[key] }
    override fun moveToNext(): Boolean = primitive("move:${index + 1}") { ++index < rows.size }
    fun enumerate(
      opener: () -> Fixture? = { open() },
      adapter: (Fixture) -> StrictCursor = { it },
      uri: (String) -> String = { "content://provider/tree/root/document/$it" },
      interrupted: () -> Boolean = { Thread.currentThread().isInterrupted },
      observer: (StrictObservation) -> Unit = { observed.add(it.copy(datum = it.datum.toMap())) }
    ) = StrictTreeQueryCore.enumerate(opener, { it.close() }, adapter, uri, interrupted, observer)
    fun cleanup() {
      // Test owns the fake resource even when the product has failed to close it.
      producer.clear(); observed.clear(); rows = emptyList(); extras.clear()
      Thread.interrupted()
      if (initialInterrupt) Thread.currentThread().interrupt()
      assertEquals("CLEANUP: interrupt state leaked", initialInterrupt, Thread.currentThread().isInterrupted)
    }
  }

  private fun rejected(body: () -> Any?): Throwable {
    try { body() } catch (error: Throwable) { return error }
    throw AssertionError("strict query unexpectedly published an inventory")
  }

  @Test fun EG_J01_null_is_rejected_but_real_empty_cursor_succeeds() {
    val f = Fixture()
    try {
      rejected { f.enumerate(opener = { null }) }
      assertEquals(0, f.closes)
      assertEquals(emptyList<StrictChild>(), f.enumerate())
      assertEquals(1, f.opens); assertEquals(1, f.closes)
      assertTrue(f.producer.contains("move:0:return:false"))
    } finally { f.cleanup() }
  }

  @Test fun EG_J02_actual_query_errors_propagate_without_invented_close() {
    for (error in listOf(SecurityException("revoked"), IllegalStateException("provider"))) {
      val f = Fixture()
      try {
        f.fault = "query"; f.failure = error
        assertSame(error, rejected { f.enumerate() })
        assertEquals(0, f.closes)
        assertEquals(listOf("query:enter", "query:throw"), f.producer)
      } finally { f.cleanup() }
    }
  }

  @Test fun EG_J03_move_failure_before_during_or_after_rows_never_publishes_partial() {
    for (at in 0..2) {
      val f = Fixture()
      try {
        f.rows = listOf(row, row); f.fault = "move:$at"
        assertSame(f.failure, rejected { f.enumerate() })
        assertEquals(1, f.closes)
        assertTrue(f.producer.contains("move:$at:throw"))
      } finally { f.cleanup() }
    }
  }

  @Test fun EG_J04_columns_required_even_empty_and_raw_metadata_is_strict() {
    for (column in columns) {
      val f = Fixture()
      try {
        f.missingColumn = column
        assertTrue(rejected { f.enumerate() }.message!!.contains("missing:$column"))
        assertEquals(1, f.closes)
      } finally { f.cleanup() }
    }
    for (slot in 0..2) for (bad in listOf(null, "", "  ")) {
      val f = Fixture()
      try {
        f.rows = listOf(row.mapIndexed { index, value -> if (index == slot) bad else value })
        rejected { f.enumerate() }
        assertEquals(1, f.opens); assertEquals(1, f.closes)
        assertTrue(f.producer.any { it.startsWith("string:$slot:") })
      } finally { f.cleanup() }
    }
    for (type in listOf(0, 1, 2, 4)) {
      val f = Fixture()
      try { f.rows = listOf(row); f.rawType = type; rejected { f.enumerate() }; assertEquals(1, f.closes) }
      finally { f.cleanup() }
    }
    val f = Fixture()
    try {
      f.rows = listOf(row)
      assertSame(f.failure, rejected { f.enumerate(uri = { throw f.failure }) })
      assertEquals(1, f.closes)
    } finally { f.cleanup() }
  }

  @Test fun EG_J05_pre_and_post_extras_uncertainty_rejects_and_closes() {
    for (point in 1..2) for (key in keys) for (method in listOf("contains", "get")) {
      val f = Fixture()
      try {
        // Earlier loading=false is an actual observed value, never erased after a later failure.
        f.extras["loading"] = false
        f.extrasByPoint[point] = mapOf("loading" to false, key to if (key == "loading") false else "provider-info")
        f.fault = "$method:$point:$key"
        assertSame(f.failure, rejected { f.enumerate() })
        assertEquals(1, f.closes)
        assertTrue(f.producer.contains("$method:$point:$key:throw"))
        val aggregate = f.observed.last { it.op == "cursor-extras" && it.phase == "throw" }
        assertEquals(true, aggregate.datum["bundleAvailable"])
        val failed = aggregate.datum[key] as Map<*, *>
        assertEquals(if (method == "get") true else null, failed["present"])
        assertEquals("unavailable", failed["rawType"])
        assertEquals(null, failed["value"])
      } finally { f.cleanup() }
    }
  }

  @Test fun EG_J05_A01_P01_P06_unknown_is_distinct_from_absence_and_observed_other() {
    for (point in 1..2) {
      val f = Fixture()
      try {
        f.fault = "contains:$point:error"
        assertSame(f.failure, rejected { f.enumerate() })
        val enter = f.observed.first { it.op == "cursor-extras" && it.phase == "enter" }
        assertNull(enter.datum["bundleAvailable"])
        val failed = f.observed.last { it.op == "cursor-extras" && it.phase == "throw" }
        assertEquals(true, failed.datum["bundleAvailable"])
        assertEquals(mapOf("present" to false, "rawType" to "absent", "value" to null), failed.datum["loading"])
        assertEquals(mapOf("present" to null, "rawType" to "unavailable", "value" to null), failed.datum["error"])
        assertEquals(1, f.closes)
      } finally { f.cleanup() }
    }
    for (key in keys) for (bad in listOf(null, true, 1, "", "warning")) {
      val f = Fixture()
      try {
        f.extras[key] = bad; rejected { f.enumerate() }
        assertEquals(1, f.opens); assertEquals(1, f.closes)
        assertTrue(f.producer.any { it.startsWith("get:1:$key:return:") })
      } finally { f.cleanup() }
    }
    val f = Fixture()
    try { f.nullExtras = true; rejected { f.enumerate() }; assertEquals(1, f.closes) }
    finally { f.cleanup() }
  }

  @Test fun EG_J06_close_failure_rejects_and_secondary_is_suppressed_under_actual_primary() {
    val f = Fixture()
    try {
      f.closeFailure = IllegalStateException("close-failure")
      assertSame(f.closeFailure, rejected { f.enumerate() })
      assertEquals(1, f.closes)
    } finally { f.cleanup() }
    val both = Fixture()
    try {
      both.fault = "move:0"; both.closeFailure = IllegalArgumentException("secondary")
      assertSame(both.failure, rejected { both.enumerate() })
      assertEquals(listOf(both.closeFailure), both.failure.suppressed.toList())
      assertEquals(1, both.closes)
    } finally { both.cleanup() }
  }

  @Test fun EG_J07_interrupt_before_open_during_traversal_and_after_close_preserves_flag() {
    val wasInterrupted = Thread.interrupted()
    try {
      for (at in listOf(1, 2, 3)) {
        val f = Fixture(); var checks = 0
        try {
          val error = rejected { f.enumerate(interrupted = { if (++checks == at) Thread.currentThread().interrupt(); Thread.currentThread().isInterrupted }) }
          assertTrue(error is InterruptedException)
          assertTrue(Thread.currentThread().isInterrupted)
          assertEquals(if (at == 1) 0 else 1, f.closes)
        } finally { f.cleanup() }
      }
    } finally { Thread.interrupted(); if (wasInterrupted) Thread.currentThread().interrupt() }
  }

  @Test fun EG_J08_exact_opaque_rows_and_duplicates_survive_without_filename_uri() {
    val f = Fixture()
    try {
      f.rows = listOf(row, row, listOf("directory-id", "same-name", "vnd.android.document/directory"))
      val result = f.enumerate(uri = { "content://real/opaque/$it" })
      assertEquals(3, result.size); assertEquals(result[0], result[1])
      assertEquals(row[0], result[0].documentId); assertEquals(row[1], result[0].name)
      assertEquals("content://real/opaque/${row[0]}", result[0].uri)
      assertEquals("directory", result[2].kind); assertEquals(1, f.closes)
    } finally { f.cleanup() }
  }

  @Test fun EG_J09_adapter_or_observer_failure_after_acquisition_still_closes_raw() {
    val f = Fixture()
    try {
      assertSame(f.failure, rejected { f.enumerate(adapter = { throw f.failure }) })
      assertEquals(1, f.closes)
    } finally { f.cleanup() }
    val observer = Fixture()
    try {
      assertSame(observer.failure, rejected { observer.enumerate(observer = {
        if (it.op == "cursor-columns") throw observer.failure
      }) })
      assertEquals(1, observer.closes)
    } finally { observer.cleanup() }
  }

  @Test fun EG_J10_fresh_second_query_cannot_reuse_first_success_after_uncertainty() {
    val f = Fixture()
    try {
      f.rows = listOf(row); assertEquals(1, f.enumerate().size)
      f.fault = "query"
      assertSame(f.failure, rejected { f.enumerate() })
      assertEquals(1, f.closes)
      assertEquals(2, f.producer.count { it == "query:enter" })
    } finally { f.cleanup() }
  }

  @Test fun EG_J11_each_metadata_primitive_failure_closes_without_partial_rows() {
    for (slot in 0..2) for (method in listOf("type", "string")) {
      val f = Fixture()
      try {
        f.rows = listOf(row); f.fault = "$method:$slot"
        assertSame(f.failure, rejected { f.enumerate() })
        assertEquals(1, f.closes)
        assertTrue(f.observed.none { it.op == "cursor-row" && it.phase == "return" })
        assertEquals(1, f.observed.count { it.op == "cursor-close" && it.phase == "return" })
      } finally { f.cleanup() }
    }
  }

  @Test fun EG_J12_before_and_after_loading_or_provider_signals_never_clear_uncertainty() {
    for (point in 1..2) for (key in keys) for (bad in listOf(null, true, 1, "", "warning")) {
      val f = Fixture()
      try {
        f.rows = listOf(row)
        f.extrasByPoint[point] = mapOf(key to bad)
        rejected { f.enumerate() }
        assertEquals(1, f.closes)
        assertEquals(if (point == 1) 0 else 1, f.producer.count { it == "move:1:return:false" })
      } finally { f.cleanup() }
    }
    val good = Fixture()
    try {
      good.extras["loading"] = false
      assertEquals(emptyList<StrictChild>(), good.enumerate())
      assertEquals(2, good.extrasPoint)
      assertTrue(good.producer.indexOf("move:0:return:false") < good.producer.indexOf("extras:2:enter"))
      assertEquals(1, good.closes)
    } finally { good.cleanup() }
  }

  @Test fun EG_J13_extras_getter_failure_retains_unknown_bundle_and_primary_with_close_failure() {
    for (point in 1..2) {
      val f = Fixture()
      try {
        f.fault = "extras:$point"; f.closeFailure = IllegalStateException("close-secondary")
        assertSame(f.failure, rejected { f.enumerate() })
        assertEquals(listOf(f.closeFailure), f.failure.suppressed.toList())
        val failed = f.observed.last { it.op == "cursor-extras" && it.phase == "throw" }
        assertNull(failed.datum["bundleAvailable"])
        assertEquals(mapOf("present" to null, "rawType" to "unavailable", "value" to null), failed.datum["loading"])
        val close = f.observed.last { it.op == "cursor-close" }
        assertEquals("throw", close.phase); assertEquals("threw", close.datum["outcome"])
        assertEquals(1, f.closes)
      } finally { f.cleanup() }
    }
  }

  @Test fun EG_J14_observer_close_failure_cannot_skip_close_or_forge_a_raw_close_failure() {
    for (phase in listOf("enter", "return")) {
      val f = Fixture()
      try {
        assertSame(f.failure, rejected { f.enumerate(observer = {
          f.observed.add(it)
          if (it.op == "cursor-close" && it.phase == phase) throw f.failure
        }) })
        assertEquals(1, f.closes)
        assertTrue(f.observed.none { it.op == "cursor-close" && it.phase == "throw" })
        assertEquals("returned", f.observed.last().datum["outcome"])
      } finally { f.cleanup() }
    }
  }

  @Test fun EG_J15_observations_are_paired_detached_and_use_closed_field_shapes() {
    val f = Fixture()
    try {
      f.rows = listOf(row)
      f.enumerate()
      for ((_, events) in f.observed.groupBy { it.callId }) {
        assertEquals(listOf("enter", "return"), events.map { it.phase })
        assertEquals(1, events.map { it.parentCallId }.distinct().size)
      }
      val aggregate = f.observed.first { it.op == "cursor-extras" }
      assertNull(aggregate.datum["bundleAvailable"])
      assertEquals(mapOf("present" to null, "rawType" to "unavailable", "value" to null), aggregate.datum["loading"])
      for (event in f.observed.filter { it.op == "cursor-field" }) {
        assertEquals(setOf("kind", "column", "columnIndex", "method", "returned"), event.datum.keys)
      }
      val names = f.observed.first { it.op == "cursor-columns" }.datum["names"] as List<*>
      assertTrue(rejected { (names as MutableList<Any?>)[0] = "corrupt" } is UnsupportedOperationException)
      assertEquals("document_id", names[0])
    } finally { f.cleanup() }
  }
}
