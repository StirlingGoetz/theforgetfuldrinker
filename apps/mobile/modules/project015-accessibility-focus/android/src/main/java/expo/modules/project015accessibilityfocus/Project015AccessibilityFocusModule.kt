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
  override fun definition() = ModuleDefinition {
    Name("Project015AccessibilityFocus")
    AsyncFunction("requestAccessibilityFocus") { tag: Int, promise: Promise ->
      requestFocus(tag, promise)
    }.runOnQueue(Queues.MAIN)
  }

  private fun requestFocus(tag: Int, promise: Promise) {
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
    try {
      val mainHandler = Handler(Looper.getMainLooper())
      Choreographer.getInstance().postFrameCallback { _ ->
        try {
          // Frame callbacks precede traversal. Queue checks after this doFrame returns.
          val posted = mainHandler.post {
            val outcome = try {
              run {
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
                if (current.isAccessibilityFocused) return@run "already-focused"
                // No queued work between the current-tree checks and this sole action.
                if (current.performAccessibilityAction(
                    AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null
                  )) "action-accepted" else "action-rejected"
              }
            } catch (_: Exception) {
              "native-error"
            }
            promise.resolve(outcome)
          }
          if (!posted) promise.resolve("native-error")
        } catch (_: Exception) {
          promise.resolve("native-error")
        }
      }
    } catch (_: Exception) {
      promise.resolve("native-error")
    }
  }
}
