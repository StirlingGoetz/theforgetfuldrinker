package expo.modules.project015backuptree

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class Project015BackupTreeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Project015BackupTree")
    AsyncFunction("listChildrenStrict") { grant: String ->
      val context = appContext.reactContext ?: throw Exceptions.AppContextLost()
      StrictTreeQuery.listChildrenStrict(context.contentResolver, grant)
    }
  }
}
