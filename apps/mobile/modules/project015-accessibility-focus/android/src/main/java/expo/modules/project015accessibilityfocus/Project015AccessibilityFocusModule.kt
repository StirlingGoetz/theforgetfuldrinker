package expo.modules.project015accessibilityfocus

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.view.Choreographer
import android.view.View
import android.view.ViewTreeObserver
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class Project015AccessibilityFocusModule : Module() {
  private class PendingFocus(
    val id: Long,
    val promise: Promise,
    val choreographer: Choreographer
  ) {
    var frame: Choreographer.FrameCallback? = null
    var action: Runnable? = null
    var observer: ViewTreeObserver? = null
    var layout: ViewTreeObserver.OnGlobalLayoutListener? = null
    var target: View? = null
    var detach: View.OnAttachStateChangeListener? = null
    var settled = false
  }

  private val mainHandler = Handler(Looper.getMainLooper())
  private var pending: PendingFocus? = null
  private var latestRequestId = 0L
  private var invalidatedThrough = 0L
  @Volatile private var destroyed = false

  override fun definition() = ModuleDefinition {
    Name("Project015AccessibilityFocus")
    AsyncFunction("requestAccessibilityFocus") { tag: Int, requestId: Long, promise: Promise ->
      requestFocus(tag, requestId, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("requestAccessibilityFocusAfterRemoval") { tag: Int, pickerTag: Int, requestId: Long, promise: Promise ->
      requestFocus(tag, requestId, promise, pickerTag)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("cancelAccessibilityFocus") { requestId: Long ->
      if (requestId > 0) {
        invalidatedThrough = maxOf(invalidatedThrough, requestId)
        pending?.takeIf { it.id <= invalidatedThrough }?.let { complete(it, "cancelled") }
      }
    }.runOnQueue(Queues.MAIN)
    OnDestroy {
      destroyed = true
      // Lifecycle delivery need not be on MAIN; all pending-state cleanup is.
      mainHandler.post { pending?.let { complete(it, "cancelled") } }
    }
  }

  private fun isCurrent(request: PendingFocus): Boolean =
    !destroyed && !request.settled && pending === request &&
      request.id == latestRequestId && request.id > invalidatedThrough

  private fun complete(request: PendingFocus, outcome: String) {
    if (request.settled) return
    request.settled = true
    if (pending === request) pending = null
    try {
      request.frame?.let { request.choreographer.removeFrameCallback(it) }
      request.action?.let { mainHandler.removeCallbacks(it) }
      request.layout?.let { listener ->
        request.observer?.takeIf { it.isAlive }?.removeOnGlobalLayoutListener(listener)
      }
      request.detach?.let { request.target?.removeOnAttachStateChangeListener(it) }
    } finally {
      request.frame = null
      request.action = null
      request.layout = null
      request.observer = null
      request.target = null
      request.detach = null
      request.promise.resolve(outcome)
    }
  }

  private fun requestFocus(tag: Int, requestId: Long, promise: Promise, pickerTag: Int? = null) {
    if (destroyed) return promise.resolve("native-unavailable")
    if (requestId <= 0) return promise.resolve("native-error")
    // A cancellation delivered first still invalidates the later bridge request.
    if (requestId <= invalidatedThrough) return promise.resolve("cancelled")
    if (requestId <= latestRequestId) return promise.resolve("superseded")
    latestRequestId = requestId
    pending?.let { complete(it, "superseded") }
    if (tag <= 0) return promise.resolve("target-missing")
    if (pickerTag != null && (pickerTag <= 0 || pickerTag == tag)) {
      return promise.resolve("target-not-ready")
    }
    val context = appContext.reactContext ?: return promise.resolve("native-unavailable")
    val manager = context.getSystemService(Context.ACCESSIBILITY_SERVICE) as? AccessibilityManager
    if (manager == null || !manager.isEnabled || !manager.isTouchExplorationEnabled) {
      return promise.resolve("accessibility-inactive")
    }
    val original = try {
      appContext.findView<View>(tag)
    } catch (_: Exception) {
      null
    } ?: return promise.resolve("target-missing")
    if (!original.isAttachedToWindow) return promise.resolve("target-not-ready")
    val request = try {
      PendingFocus(requestId, promise, Choreographer.getInstance())
    } catch (_: Exception) {
      return promise.resolve("native-error")
    }
    pending = request
    if (pickerTag != null) {
      observeRemoval(request, tag, pickerTag, original, context)
      return
    }
    try {
      val frame = Choreographer.FrameCallback {
        request.frame = null
        if (!isCurrent(request)) {
          complete(request, "cancelled")
          return@FrameCallback
        }
        try {
          // Frame callbacks precede traversal. Queue checks after this doFrame returns.
          // This retains the existing timing; it does not settle TalkBack arbitration.
          val action = Runnable {
            request.action = null
            val outcome = try {
              focusOnce(request, tag, original, context)
            } catch (_: Exception) {
              "native-error"
            }
            complete(request, outcome)
          }
          request.action = action
          if (!mainHandler.post(action)) complete(request, "native-error")
        } catch (_: Exception) {
          complete(request, "native-error")
        }
      }
      request.frame = frame
      request.choreographer.postFrameCallback(frame)
    } catch (_: Exception) {
      complete(request, "native-error")
    }
  }

  // Eligibility and the sole action share the MAIN turn, for both entry points.
  private fun focusOnce(request: PendingFocus, tag: Int, original: View, context: Context): String {
    if (!isCurrent(request)) return "cancelled"
    val currentContext = appContext.reactContext
      ?: return "native-unavailable"
    if (currentContext !== context) return "native-unavailable"
    val currentManager = currentContext.getSystemService(Context.ACCESSIBILITY_SERVICE)
      as? AccessibilityManager
    if (currentManager == null || !currentManager.isEnabled ||
      !currentManager.isTouchExplorationEnabled
    ) return "accessibility-inactive"
    val current = try {
      appContext.findView<View>(tag)
    } catch (_: Exception) {
      null
    } ?: return "target-missing"
    if (current !== original) return "target-missing"
    if (!current.isImportantForAccessibility) return "target-not-ready"
    var ancestor: View? = current
    while (ancestor != null) {
      if (!ancestor.isAttachedToWindow || !ancestor.isShown ||
        ancestor.windowVisibility != View.VISIBLE ||
        ancestor.importantForAccessibility ==
          View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      ) return "target-not-ready"
      ancestor = ancestor.parent as? View
    }
    if (!isCurrent(request)) return "cancelled"
    if (current.isAccessibilityFocused) return "already-focused"
    // No queued work between the current-tree checks and this sole action.
    return if (current.performAccessibilityAction(
        AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null
      )) "action-accepted" else "action-rejected"
  }

  private fun observeRemoval(
    request: PendingFocus, tag: Int, pickerTag: Int, original: View, context: Context
  ) {
    val root = original.rootView
    try {
      val observer = root.viewTreeObserver
      if (!observer.isAlive) return complete(request, "target-not-ready")
      val layout = ViewTreeObserver.OnGlobalLayoutListener {
        if (!isCurrent(request)) {
          complete(request, "cancelled")
        } else {
          try {
            if (appContext.reactContext !== context || original.rootView !== root) {
              complete(request, "native-unavailable")
            } else if (!original.isAttachedToWindow || root.findViewById<View>(tag) !== original) {
              complete(request, "target-missing")
            } else if (root.findViewById<View>(pickerTag) == null) {
              // RN assigns reactTag as View.id. Absence in this retained native
              // root, at actual layout, gates removal independently of JS commit.
              // Layout is not a TalkBack receipt or service arbitration fence.
              complete(request, focusOnce(request, tag, original, context))
            }
            // Still attached: wait for the removal's real layout, without a timer.
          } catch (_: Exception) {
            complete(request, "native-error")
          }
        }
      }
      val detach = object : View.OnAttachStateChangeListener {
        override fun onViewAttachedToWindow(view: View) = Unit
        override fun onViewDetachedFromWindow(view: View) {
          complete(request, "target-not-ready")
        }
      }
      request.observer = observer
      request.layout = layout
      request.target = original
      request.detach = detach
      observer.addOnGlobalLayoutListener(layout)
      original.addOnAttachStateChangeListener(detach)
      // Request an actual traversal even when the closing mount beat dispatch.
      root.requestLayout()
    } catch (_: Exception) {
      complete(request, "native-error")
    }
  }
}
