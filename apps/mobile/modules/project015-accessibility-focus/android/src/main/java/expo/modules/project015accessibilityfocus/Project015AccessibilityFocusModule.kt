package expo.modules.project015accessibilityfocus

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.view.Choreographer
import android.view.View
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
    } finally {
      request.frame = null
      request.action = null
      request.promise.resolve(outcome)
    }
  }

  private fun requestFocus(tag: Int, requestId: Long, promise: Promise) {
    if (destroyed) return promise.resolve("native-unavailable")
    if (requestId <= 0) return promise.resolve("native-error")
    // A cancellation delivered first still invalidates the later bridge request.
    if (requestId <= invalidatedThrough) return promise.resolve("cancelled")
    if (requestId <= latestRequestId) return promise.resolve("superseded")
    latestRequestId = requestId
    pending?.let { complete(it, "superseded") }
    if (tag <= 0) return promise.resolve("target-missing")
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
              run {
                if (!isCurrent(request)) return@run "cancelled"
                val currentContext = appContext.reactContext
                  ?: return@run "native-unavailable"
                if (currentContext !== context) return@run "native-unavailable"
                val currentManager = currentContext.getSystemService(Context.ACCESSIBILITY_SERVICE)
                  as? AccessibilityManager
                if (currentManager == null || !currentManager.isEnabled ||
                  !currentManager.isTouchExplorationEnabled
                ) return@run "accessibility-inactive"
                val current = try {
                  appContext.findView<View>(tag)
                } catch (_: Exception) {
                  null
                } ?: return@run "target-missing"
                if (current !== original) return@run "target-missing"
                if (!current.isImportantForAccessibility) return@run "target-not-ready"
                var ancestor: View? = current
                while (ancestor != null) {
                  if (!ancestor.isAttachedToWindow || !ancestor.isShown ||
                    ancestor.windowVisibility != View.VISIBLE ||
                    ancestor.importantForAccessibility ==
                      View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
                  ) return@run "target-not-ready"
                  ancestor = ancestor.parent as? View
                }
                if (!isCurrent(request)) return@run "cancelled"
                if (current.isAccessibilityFocused) return@run "already-focused"
                // No queued work between the current-tree checks and this sole action.
                if (current.performAccessibilityAction(
                    AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null
                  )) "action-accepted" else "action-rejected"
              }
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
}
