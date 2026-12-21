// Independent, explicit distribution inputs. Never recurse through a host or its local SDKs.
const under = (dir, names) => names.map(name => dir + '/' + name)

function android(language, ext) {
  return under('Android/' + language, [
    'LICENSE', 'README.md', 'build.gradle.kts', 'settings.gradle.kts', 'src/main/AndroidManifest.xml',
    ...under('src/main/java/com/jobs/im/kits/' + language.toLowerCase(),
      ['ChatSession', 'ChatTarget', 'JobsIMChatRoomView', 'JobsIMChatView', 'JobsIMDirectChatView'].map(n => n + '.' + ext)),
    ...['values', 'values-zh', 'values-zh-rTW'].map(n => 'src/main/res/' + n + '/strings.xml')
  ])
}

const modules = [
  'README.md', 'jobsim-kits.json',
  ...under('RN', ['README.md', 'package.json', 'index.tsx', 'session.ts', 'session.test.mjs']),
  ...under('Web', ['JobsIMHostChat.js', 'ChatRoom.js', 'DirectChat.js']),
  ...under('iOS/Swift', ['JobsIMKitsSwift.podspec', 'LICENSE', 'README.md', 'Core/JobsIMSwiftChatContract.swift', 'Core/JobsIMSwiftChatPanel.swift']),
  ...under('iOS/ObjectiveC', ['JobsIMKitsObjC.podspec', 'LICENSE', 'README.md', 'Core/JobsIMKitsObjC.h',
    'Core/JobsIMObjCChatContract.h', 'Core/JobsIMObjCChatContract.m', 'Core/JobsIMObjCChatPanel.h', 'Core/JobsIMObjCChatPanel.m']),
  ...android('Java', 'java'), ...android('Kotlin', 'kt'),
  ...under('Flutter/JobsIMHostChat', ['pubspec.yaml', 'README.md', 'lib/jobsim_chat_room.dart', 'lib/jobsim_direct_chat.dart', 'lib/jobsim_host_chat.dart']),
  ...under('HarmonyOS/ArkTS', ['Index.ets', 'LICENSE', 'README.md', 'build-profile.json5', 'hvigorfile.ts', 'oh-package.json5',
    'src/main/ets/ChatPanels.ets', 'src/main/ets/ChatSession.ts', 'src/main/module.json5', 'tests/ChatSession.test.mjs']),
  ...under('HarmonyOS/Cangjie', ['LICENSE', 'README.md', 'cjpm.toml', 'src/arkui/chat_panels.cj', 'src/chat.cj'])
]

export const codeRoot = '代码/项目代码'
export const kitFiles = ['LICENSE', 'README.md', ...under(codeRoot, modules)]
