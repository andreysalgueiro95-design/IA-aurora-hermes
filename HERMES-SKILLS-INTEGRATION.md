# Integração das Hermes Skills na Aurora

A Aurora foi adaptada para descobrir `SKILL.md` recursivamente em `skills/` e `skills/optional/`.

## O que foi adicionado

- Catálogo local das 210 skills encontradas nos diretórios `skills/` e `optional-skills/` do pacote Hermes recebido.
- Carregamento sob demanda por nome com `carregar_skill`.
- Pesquisa de skills com `listar_skills`.
- Leitura progressiva de `references/`, `templates/` e `scripts/` com `ler_arquivo_da_skill`.
- Revarredura do catálogo com `recarregar_skills`.
- Injeção automática de contexto para as skills mais relevantes à mensagem do usuário.
- Ponte de terminal com `executar_comando` para workflows que realmente exigem comandos locais.
- Preservação do acervo original e dos avisos de licença existentes.

## Observação

Uma skill é conhecimento e procedimento. Ela não cria magicamente contas, credenciais, APIs, aplicativos externos ou programas que não estejam instalados. Quando uma skill exigir uma dependência externa, a Aurora deve informar a dependência e usar apenas as ferramentas realmente disponíveis.
