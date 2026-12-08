#!/usr/bin/env node
// Kiểm mọi kịch bản, bộ kỹ năng, mẫu Thư viện văn phòng, nhật ký «Có gì mới» và bộ dựng video trước khi đóng gói: manifest, luật tên tệp (giống app), trần dung lượng, quét bí mật.
//   node tools/check.mjs            (in lỗi, thoát mã 1 nếu có)
import { denylistProblem, imageMetadataProblems, listFiles, loadApiTemplates, loadChangelog, loadCommunity, loadConfig, loadOffices, loadScenario, loadSkills, loadVideoEngine, scanSecrets, scenarioIds } from './lib.mjs';
import { loadVideoKit } from './videokit.mjs';

const config = loadConfig({ needKey: false });
// Thiếu danh sách chặn: vẫn kiểm phần khác (báo ở đầu + cuối, không đổi mã thoát), còn `build` từ chối đóng gói.
const denylist = denylistProblem();
if (denylist) console.warn(`⚠ ${denylist}\n  \`npm run build\` (bước phát hành) sẽ từ chối chạy. Chép tệp của CNV từ máy cũ, không tự viết.`);
let failed = false;
for (const id of scenarioIds()) {
  const { dir, manifest, problems } = loadScenario(id, config);
  const { files, problems: fileProblems, total } = listFiles(dir);
  const secrets = scanSecrets(files, config.scan_allow ?? []);
  const all = [...problems, ...fileProblems, ...imageMetadataProblems(files), ...secrets.map((line) => `bí mật? ${line}`)];
  if (all.length) {
    failed = true;
    console.error(`✖ ${id}`);
    for (const line of all) console.error(`   ${line}`);
  } else {
    console.log(`✔ ${id} ${manifest.version}: ${files.length} tệp, ${(total / 1024).toFixed(0)} KB`);
  }
}
const skills = loadSkills(config);
if (skills.problems.length) {
  failed = true;
  console.error('✖ skills');
  for (const line of skills.problems) console.error(`   ${line}`);
} else {
  console.log(`✔ skills: ${skills.entries.length} kỹ năng`);
}
const community = loadCommunity(config, skills.entries);
if (community.problems.length) {
  failed = true;
  console.error('✖ community');
  for (const line of community.problems) console.error(`   ${line}`);
} else {
  console.log(`✔ community: ${community.skills.length} kỹ năng cộng đồng, ${community.plugins.length} plugin`);
}
const offices = loadOffices(config);
if (offices.problems.length) {
  failed = true;
  console.error('✖ offices');
  for (const line of offices.problems) console.error(`   ${line}`);
} else {
  console.log(`✔ offices: ${offices.entries.length} mẫu văn phòng`);
}
const changelog = loadChangelog();
if (changelog.problems.length) {
  failed = true;
  console.error('✖ changelog');
  for (const line of changelog.problems) console.error(`   ${line}`);
} else {
  console.log(`✔ changelog: ${changelog.entries.length} bản đè nhật ký của app`);
}
const apiTemplates = loadApiTemplates(config);
if (apiTemplates.problems.length) {
  failed = true;
  console.error('✖ api-templates');
  for (const line of apiTemplates.problems) console.error(`   ${line}`);
} else if (apiTemplates.entries.length) {
  console.log(`✔ api-templates: ${apiTemplates.entries.length} mẫu kết nối (${apiTemplates.entries.map((t) => t.id).join(', ')})`);
}
const video = loadVideoEngine();
if (video.problems.length) {
  failed = true;
  console.error('✖ video/engine.json');
  for (const line of video.problems) console.error(`   ${line}`);
} else if (video.engine) {
  console.log(`✔ video: bộ dựng cho ${Object.keys(video.engine.builds).join(', ')}`);
}
const kit = loadVideoKit();
if (kit.problems.length) {
  failed = true;
  console.error('✖ video (bộ làm video)');
  for (const line of kit.problems) console.error(`   ${line}`);
} else if (kit.kit) {
  const fonts = kit.fonts.manifest.families.reduce((sum, family) => sum + family.files.length, 0);
  console.log(`✔ video: ${kit.fonts.manifest.families.length} họ phông (${fonts} tệp), ${kit.styles.length} phong cách, ${kit.sfx.manifest.sounds.length} tiếng hiệu ứng, model chép lời ${kit.kit.asr?.version ?? '—'}`);
}
if (denylist) console.warn('⚠ Lượt kiểm này chạy KHÔNG có danh sách chặn (xem dòng đầu): chưa đủ để phát hành.');
process.exit(failed ? 1 : 0);
