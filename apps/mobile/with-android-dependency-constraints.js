// Constrain existing transitive dependencies without adding them to the app.
const { withAppBuildGradle } = require("expo/config-plugins");

const marker = "// Project 015 Android dependency constraints";
const block = `${marker}
dependencies {
    constraints {
        implementation("com.google.code.gson:gson") {
            version { strictly("2.11.0") }
        }
        implementation("commons-io:commons-io") {
            version { strictly("2.16.1") }
        }
    }
}`;

function withAndroidDependencyConstraints(config) {
	return withAppBuildGradle(config, (mod) => {
		const file = mod.modResults;
		if (file.language !== "groovy") {
			throw new Error("Android dependency constraints require Groovy app/build.gradle");
		}
		const parts = file.contents.split(marker);
		if (parts.length === 1) {
			file.contents = `${file.contents.trimEnd()}\n\n${block}\n`;
		} else if (parts.length !== 2 || !file.contents.includes(block)) {
			throw new Error("Conflicting Android dependency constraints in app/build.gradle");
		}
		return mod;
	});
}

module.exports = withAndroidDependencyConstraints;
