import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

export interface SkillMeta {
  name: string;
  description: string;
  version?: string;
  author?: string;
  license?: string;
  platforms?: string[];
  tags: string[];
  relatedSkills: string[];
  category: string;
  source: 'bundled' | 'optional';
  skillDir: string;
  skillFile: string;
}

export interface SkillRecord {
  meta: SkillMeta;
  content: string;
}

const QUERY_EXPANSIONS: Record<string, string[]> = {
  arquitetura: ['architecture'],
  diagrama: ['diagram', 'architecture-diagram'],
  programacao: ['programming', 'software-development', 'code'],
  programação: ['programming', 'software-development', 'code'],
  site: ['web', 'website', 'web-development'],
  aplicativo: ['app', 'application', 'mobile'],
  apps: ['app', 'application', 'mobile'],
  pesquisa: ['research'],
  pesquisar: ['search', 'research'],
  email: ['email'],
  'e-mail': ['email'],
  planilha: ['xlsx', 'spreadsheet'],
  excel: ['xlsx', 'spreadsheet'],
  pdf: ['pdf'],
  apresentacao: ['powerpoint', 'presentation'],
  apresentação: ['powerpoint', 'presentation'],
  imagem: ['image', 'visual'],
  video: ['video'],
  github: ['github'],
  depuracao: ['debugging'],
  depuração: ['debugging'],
  testes: ['testing', 'test-driven-development'],
  teste: ['testing', 'test-driven-development'],
  ia: ['ai', 'agents', 'machine-learning'],
  inteligencia: ['ai', 'agents', 'machine-learning'],
  internet: ['web', 'research'],
};

const STOPWORDS = new Set([
  'a', 'à', 'ao', 'aos', 'as', 'até', 'com', 'como', 'da', 'das', 'de', 'do', 'dos', 'e',
  'em', 'entre', 'essa', 'esse', 'esta', 'este', 'eu', 'for', 'isso', 'mais', 'me', 'na', 'nas',
  'no', 'nos', 'o', 'os', 'ou', 'para', 'por', 'que', 'se', 'sem', 'sobre', 'uma', 'um', 'vou',
  'quero', 'preciso', 'fazer', 'criar', 'faca', 'faça', 'the', 'and', 'for', 'with', 'from',
  'this', 'that', 'into', 'use', 'using', 'how', 'to', 'of', 'in', 'on', 'is', 'are', 'an'
]);

function tokenize(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9_+-]+/i)
    .map(s => s.trim())
    .filter(s => s.length >= 3 && !STOPWORDS.has(s));
}

function parseFrontmatter(content: string): Record<string, any> {
  if (!content.startsWith('---')) return {};
  const end = content.indexOf('\n---', 3);
  if (end === -1) return {};
  const raw = content.slice(3, end).trim();
  try {
    const parsed = yaml.load(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, any>) : {};
  } catch {
    return {};
  }
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map(s => s.trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(/[,;]+/).map(s => s.trim()).filter(Boolean);
  return [];
}

function walkSkillFiles(root: string): string[] {
  if (!fs.existsSync(root)) return [];
  const results: string[] = [];
  const ignored = new Set(['node_modules', '.git', '.venv', 'venv', '__pycache__']);

  const visit = (dir: string) => {
    let entries: fs.Dirent[];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (ignored.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile() && entry.name === 'SKILL.md') results.push(full);
    }
  };

  visit(root);
  return results.sort((a, b) => a.localeCompare(b));
}

export class SkillEngine {
  private rootDir: string;
  private records = new Map<string, SkillRecord>();
  private aliases = new Map<string, string>();
  private allRecords: SkillRecord[] = [];
  private searchTokens = new WeakMap<SkillRecord, Set<string>>();

  constructor(rootDir = path.join(process.cwd(), 'skills')) {
    this.rootDir = path.resolve(rootDir);
    this.reload();
  }

  reload(): void {
    this.records.clear();
    this.aliases.clear();
    this.allRecords = [];
    this.searchTokens = new WeakMap();

    for (const skillFile of walkSkillFiles(this.rootDir)) {
      try {
        const content = fs.readFileSync(skillFile, 'utf-8');
        const fm = parseFrontmatter(content);
        const relative = path.relative(this.rootDir, skillFile);
        const parts = relative.split(path.sep);
        const source: 'bundled' | 'optional' = parts[0] === 'optional' ? 'optional' : 'bundled';
        const categoryParts = source === 'optional' ? parts.slice(1, -2) : parts.slice(0, -2);
        const category = categoryParts.join('/') || 'general';
        const name = String(fm.name || path.basename(path.dirname(skillFile))).trim();
        if (!name) continue;

        const hermesMeta = fm?.metadata?.hermes && typeof fm.metadata.hermes === 'object'
          ? fm.metadata.hermes : {};
        const meta: SkillMeta = {
          name,
          description: String(fm.description || '').trim(),
          version: fm.version ? String(fm.version) : undefined,
          author: fm.author ? String(fm.author) : undefined,
          license: fm.license ? String(fm.license) : undefined,
          platforms: asStringArray(fm.platforms),
          tags: asStringArray(hermesMeta.tags ?? fm.tags),
          relatedSkills: asStringArray(hermesMeta.related_skills ?? fm.related_skills),
          category,
          source,
          skillDir: path.dirname(skillFile),
          skillFile,
        };
        const record = { meta, content };
        const searchText = [
          meta.name, meta.description, meta.category, meta.tags.join(' '),
          meta.relatedSkills.join(' '), content.slice(0, 7000)
        ].join(' ');
        this.searchTokens.set(record, new Set(tokenize(searchText)));
        this.allRecords.push(record);
        if (!this.records.has(name)) {
          this.records.set(name, record);
        }
        this.aliases.set(this.slug(name), name);
        this.aliases.set(this.slug(path.basename(path.dirname(skillFile))), name);
      } catch (error) {
        console.warn(`⚠️ Não foi possível carregar skill ${skillFile}:`, error);
      }
    }

    this.allRecords.sort((a, b) => a.meta.name.localeCompare(b.meta.name));
  }

  count(): number { return this.allRecords.length; }
  getRoot(): string { return this.rootDir; }

  list(query = '', limit = 40): SkillMeta[] {
    const q = query.trim().toLowerCase();
    const data = !q ? this.allRecords : this.search(query, Math.max(limit, 100));
    return data.slice(0, limit).map(r => r.meta);
  }

  search(query: string, limit = 8): SkillRecord[] {
    const normalized = tokenize(query);
    const expanded = new Set(normalized);
    for (const token of normalized) {
      for (const synonym of QUERY_EXPANSIONS[token] ?? []) {
        for (const expandedToken of tokenize(synonym)) expanded.add(expandedToken);
      }
    }
    const qTokens = [...expanded];
    if (!qTokens.length) return this.allRecords.slice(0, limit);

    const scored = this.allRecords.map(record => {
      const haySet = this.searchTokens.get(record) ?? new Set<string>();
      let score = 0;
      for (const token of qTokens) {
        if (record.meta.name.toLowerCase().includes(token)) score += 10;
        if (record.meta.tags.some(t => t.toLowerCase().includes(token))) score += 6;
        if (record.meta.category.toLowerCase().includes(token)) score += 4;
        if (haySet.has(token)) score += 2;
      }
      return { record, score };
    });

    return scored
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score || a.record.meta.name.localeCompare(b.record.meta.name))
      .slice(0, limit)
      .map(x => x.record);
  }

  get(name: string): SkillRecord | undefined {
    const direct = this.records.get(name);
    if (direct) return direct;
    const resolved = this.aliases.get(this.slug(name));
    return resolved ? this.records.get(resolved) : undefined;
  }

  readSupportFile(name: string, filePath: string): string {
    const skill = this.get(name);
    if (!skill) throw new Error(`Skill não encontrada: ${name}`);
    const root = path.resolve(skill.meta.skillDir);
    const candidate = path.resolve(root, filePath);
    if (!candidate.startsWith(root + path.sep) && candidate !== root) {
      throw new Error('Caminho do arquivo da skill inválido.');
    }
    if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
      throw new Error(`Arquivo não encontrado na skill: ${filePath}`);
    }
    return fs.readFileSync(candidate, 'utf-8');
  }

  findRelevantContext(userInput: string, maxSkills = 3, maxChars = 30000): string {
    const relevant = this.search(userInput, maxSkills);
    if (!relevant.length) return '';

    const chunks: string[] = [];
    let used = 0;
    for (const skill of relevant) {
      const remaining = maxChars - used;
      if (remaining < 1200) break;
      const slice = skill.content.slice(0, Math.min(10000, remaining));
      const chunk = `\n=== SKILL: ${skill.meta.name} ===\nCategoria: ${skill.meta.category}\nDescrição: ${skill.meta.description}\nConteúdo:\n${slice}`;
      chunks.push(chunk);
      used += chunk.length;
    }
    return chunks.length ? `[Contexto de skills Hermes carregado automaticamente]\n${chunks.join('\n')}` : '';
  }

  buildIndexPrompt(): string {
    const grouped = new Map<string, string[]>();
    for (const r of this.allRecords) {
      const arr = grouped.get(r.meta.category) ?? [];
      arr.push(r.meta.name);
      grouped.set(r.meta.category, arr);
    }
    const lines = [...grouped.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([cat, names]) => `- ${cat}: ${names.sort().join(', ')}`);
    return [
      '## Skills Hermes disponíveis',
      `A Aurora possui ${this.count()} skills locais do Hermes.`,
      'Quando uma tarefa tiver relação com uma delas, use a ferramenta carregar_skill para carregar a instrução completa antes de agir.',
      ...lines,
    ].join('\n');
  }

  private slug(value: string): string {
    return value.toLowerCase().trim().replace(/\\/g, '/').replace(/\s+/g, '-');
  }
}
