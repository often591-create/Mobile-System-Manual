plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// APK 版直接使用仓库根目录的网页文件（index.html、assets、data），
// 编译时复制进 App，所以网页版和 APK 版的内容永远一致。
val siteDir = rootProject.projectDir.parentFile
val generatedAssets = layout.buildDirectory.dir("generated/siteAssets")

val copySite by tasks.registering(Sync::class) {
    from(siteDir) {
        include("index.html", "assets/**", "data/**")
    }
    into(generatedAssets.map { it.dir("site") })
}

android {
    namespace = "com.often591.manual"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.often591.manual"
        minSdk = 24
        targetSdk = 35
        // 每次 GitHub 自动编译时用运行编号当版本号，新版可以直接覆盖安装
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    signingConfigs {
        // 固定的签名档（Android 标准 debug 密码），确保每次编译出来的 APK 都能覆盖更新
        create("fixed") {
            storeFile = file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("fixed")
        }
        debug {
            signingConfig = signingConfigs.getByName("fixed")
        }
    }

    sourceSets["main"].assets.srcDir(generatedAssets)

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

tasks.named("preBuild") { dependsOn(copySite) }

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
