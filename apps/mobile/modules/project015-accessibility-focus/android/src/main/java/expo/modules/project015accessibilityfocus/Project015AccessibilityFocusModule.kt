package expo.modules.project015accessibilityfocus

import android.content.Context
import android.view.View
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class Project015AccessibilityFocusModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Project015AccessibilityFocus")
    AsyncFunction("requestAccessibilityFocus") { tag: Int ->
      requestFocus(tag)
    }.runOnQueue(Queues.MAIN)
  }

  private fun requestFocus(tag: Int): String {
    if (tag <= 0) return "target-missing"
    val context = appContext.reactContext ?: return "native-unavailable"
    val manager = context.getSystemService(Context.ACCESSIBILITY_SERVICE) as? AccessibilityManager
    if (manager == null || !manager.isEnabled || !manager.isTouchExplorationEnabled) {
      return "accessibility-inactive"
    }
    val view = try {
      appContext.findView<View>(tag)
    } catch (_: Exception) {
      null
    } ?: return "target-missing"
    if (!view.isImportantForAccessibility) return "target-not-ready"
    var ancestor: View? = view
    while (ancestor != null) {
      if (!ancestor.isAttachedToWindow || !ancestor.isShown ||
        ancestor.windowVisibility != View.VISIBLE ||
        ancestor.importantForAccessibility == View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      ) return "target-not-ready"
      ancestor = ancestor.parent as? View
    }
    if (view.isAccessibilityFocused) return "already-focused"
    // No posting or suspension between current native-tree checks and this one action.
    return try {
      if (view.performAccessibilityAction(AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null)) {
        "action-accepted"
      } else {
        "action-rejected"
      }
    } catch (_: Exception) {
      "native-error"
    }
  }
}
