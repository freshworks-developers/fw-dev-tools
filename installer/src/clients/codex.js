import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { copySkills, copyScripts, copySpecs, writeInstallState, prompt, REPO_ROOT, SKILLS_SRC, removeFwSkillDirs, readBrainSpecContent } from '../utils.js';
import { upsertBlock, removeBlock, upsertBrainBlock, removeBrainBlock } from '../fenced-block.js';
import { mergeMcpServer, patchMcpToken, readMcpToken, removeMcpServer } from '../mcp-merge.js';
import { CURSOR_MCP_ENTRY } from '../orchestration-spec.js';

const SPEC_SRC = join(REPO_ROOT, 'installer', 'src', 'specs', 'fw-dev-tools-spec.md');
const CODEX_ROOT = process.env.FW_TEST_CODEX_ROOT ?? join(homedir(), '.codex');
const MCP_JSON = join(CODEX_ROOT, 'mcp.json');

export function resolveMcpJsonPath() {
  return MCP_JSON;
}

export async function resolveSkillsDir() {
  const pluginJson = join(REPO_ROOT, '.codex-plugin', 'plugin.json');
  if (existsSync(pluginJson)) {
    try {
      const manifest = JSON.parse(await readFile(pluginJson, 'utf8'));
      if (manifest.skills) {
        const resolved = resolve(REPO_ROOT, manifest.skills);
        if (resolved !== SKILLS_SRC) return resolved;
      }
    } catch { /* fall through */ }
  }
  return join(CODEX_ROOT, 'skills');
}

export async function writeAgentsMdBlock(cwd = process.cwd()) {
  const cwdAgents = join(cwd, 'AGENTS.md');
  const fallbackAgents = join(CODEX_ROOT, 'AGENTS.md');
  const target = existsSync(cwdAgents) ? cwdAgents : fallbackAgents;

  const specContent = await readFile(SPEC_SRC, 'utf8');
  const block = `\n<!-- fw-dev-tools start -->\n${specContent}\n<!-- fw-dev-tools end -->\n`;

  await mkdir(CODEX_ROOT, { recursive: true });
  let existing = existsSync(target) ? await readFile(target, 'utf8') : '';
  existing = upsertBlock(existing, block);
  const brainContent = await readBrainSpecContent();
  existing = upsertBrainBlock(existing, brainContent);
  await writeFile(target, existing, 'utf8');
  return target;
}

export async function install({ yes = false } = {}) {
  console.log('→ Installing for OpenAI Codex...');

  await copyScripts();
  console.log('  ✓ Scripts installed to ~/.fw-dev-tools/scripts/');

  await copySpecs();
  console.log('  ✓ Orchestration specs copied to ~/.fw-dev-tools/specs/');

  const skillsDir = await resolveSkillsDir();
  const removed = await removeFwSkillDirs(skillsDir);
  if (removed > 0) {
    console.log(`  ✓ Removed ${removed} previous fw-dev-tools skill(s) from ${skillsDir}`);
  }
  await copySkills(skillsDir);
  console.log(`  ✓ Skills copied to ${skillsDir}`);

  const agentsPath = await writeAgentsMdBlock();
  console.log(`  ✓ Routing + agent behaviour specs written to ${agentsPath}`);

  await mkdir(CODEX_ROOT, { recursive: true });
  const mcpJson = resolveMcpJsonPath();
  const { action, backupPath } = await mergeMcpServer(mcpJson, CURSOR_MCP_ENTRY);
  if (action === 'unchanged') {
    console.log(`  ✓ MCP config already up to date`);
  } else {
    console.log(`  ✓ MCP config ${action === 'created' ? 'added' : 'merged'} in ${mcpJson}`);
    if (backupPath) console.log(`    (backup: ${backupPath})`);
  }

  const existingToken = await readMcpToken(mcpJson);
  if (existingToken) {
    console.log('  ✓ API key already configured');
  } else {
    const token = await prompt(
      '\n  Enter your Freshworks Developer Portal API key\n  (get one at https://developers.freshworks.com/developer/ → leave blank to skip):\n  > ',
      { yes }
    );
    if (token) {
      await patchMcpToken(mcpJson, token);
      console.log('  ✓ API key saved to MCP config');
    } else {
      console.log('  ℹ  API key skipped — add it later to enable fw-publish');
    }
  }

  await writeInstallState({ client: 'codex' });
  console.log('✓ fw-dev-tools installed for Codex');
  console.log('  Restart Codex to pick up skill changes.\n');
}

export async function uninstall({ yes = false } = {}) {
  const confirmed = yes
    ? 'y'
    : await prompt('Remove fw-dev-tools skills from Codex? [y/N] ', { yes });
  if (confirmed.toLowerCase() !== 'y') {
    console.log('Uninstall cancelled.');
    return;
  }

  const skillsDir = await resolveSkillsDir();
  const removed = await removeFwSkillDirs(skillsDir);
  if (removed > 0) console.log(`  ✓ Removed ${removed} fw-dev-tools skill(s) from ${skillsDir}`);

  const cwdAgents = join(process.cwd(), 'AGENTS.md');
  const fallbackAgents = join(CODEX_ROOT, 'AGENTS.md');
  for (const target of [cwdAgents, fallbackAgents]) {
    if (existsSync(target)) {
      const original = await readFile(target, 'utf8');
      let content = removeBlock(original);
      content = removeBrainBlock(content);
      if (content !== original) {
        await writeFile(target, content, 'utf8');
        console.log(`  ✓ Routing + brain blocks removed from ${target}`);
      }
    }
  }

  const mcpJson = resolveMcpJsonPath();
  const { action, backupPath } = await removeMcpServer(mcpJson);
  if (action === 'removed') {
    console.log(`  ✓ MCP server removed from ${mcpJson}`);
    if (backupPath) console.log(`    (backup: ${backupPath})`);
  }

  console.log('\n✓ Codex uninstall complete.');
}
