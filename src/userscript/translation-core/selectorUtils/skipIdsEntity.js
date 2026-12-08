/**
 * 跳过翻译的实体标识类 id 模式
 * @file src/userscript/translation-core/selectorUtils/skipIdsEntity.js
 * @description 数字编号、提交哈希、Issue/PR 编号、用户与仓库名等实体标识
 */

/** 实体标识类 id 模式（数字、哈希、编号、名称等） */
export const SKIP_ID_ENTITY_PATTERNS = [
  // 只跳过「以编号结尾」的实体 id（如 comments-42、issue-body-7）。
  // 旧规则是 /\d+/、/-\d+/、/_\d+/，把 React useId 生成的所有 id
  // （`_r_10_--label`、`_r_16_--label`）全判为技术 id，导致 Primer 菜单里
  // 带编号的项（设置 / 外观 / 无障碍 / 退出登录）永不翻译
  /-\d+$/,
  /sha-/,
  /hash-/,
  /commit-/,
  /issue-/,
  /pull-/,
  /pr-/,
  /repo-/,
  /user-/,
  /file-/,
  /blob-/,
  /tree-/,
  /branch-/,
  /tag-/,
  /release-/,
  /gist-/,
  /discussion-/,
  /comment-/,
  /review-/,
  /workflow-/,
  /action-/,
  /job-/,
  /step-/,
  /runner-/,
  /package-/,
  /registry-/,
  /marketplace-/,
  /organization-/,
  /team-/,
  /project-/,
  /milestone-/,
  /assignee-/,
  /reporter-/,
  /reviewer-/,
  /author-/,
  /committer-/,
  /contributor-/,
  /sponsor-/,
  /funding-/,
  /donation-/,
  /payment-/,
  /billing-/,
  /plan-/,
  /subscription-/,
  /license-/,
  /secret-/,
  /key-/,
  /token-/,
  /password-/,
  /credential-/,
  /certificate-/,
  /ssh-/,
];
