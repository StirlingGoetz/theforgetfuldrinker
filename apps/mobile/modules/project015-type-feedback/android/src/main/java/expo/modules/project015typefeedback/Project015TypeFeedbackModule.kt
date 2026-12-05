package expo.modules.project015typefeedback

import android.content.Context
import android.view.View
import android.view.accessibility.AccessibilityEvent
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

class Project015TypeFeedbackModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Project015TypeFeedback")
    View(TypeFeedbackView::class) {
      Events("onFeedback")
      GroupView<TypeFeedbackView> {}
    }
  }
}

class TypeFeedbackView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onFeedback by EventDispatcher()

  override fun requestSendAccessibilityEvent(child: View, event: AccessibilityEvent): Boolean {
    // Keep Android/RN's exact event and normal delivery path. This result is
    // forwarding acceptance only, never TalkBack/TTS acknowledgment.
    val type = event.eventType
    val label = event.contentDescription?.toString() ?: ""
    val forwarded = super.requestSendAccessibilityEvent(child, event)
    if (forwarded && isAttachedToWindow &&
      (type == AccessibilityEvent.TYPE_VIEW_SELECTED || type == AccessibilityEvent.TYPE_VIEW_CLICKED)) {
      onFeedback(mapOf(
        "eventType" to type,
        "label" to label,
        "dispatchedAt" to System.currentTimeMillis()
      ))
    }
    return forwarded
  }
}
