# SGGD — Frontend

Interface web do **Sistema de Gestão e Gratificação de Desempenho (SGGD)**, protótipo acadêmico voltado à avaliação CAM 1.2 de gestores, supervisores e coordenadores da Secretaria de Saúde do Recife (SESAU).

**Stack:** React 19, TypeScript, Vite, React Router. O frontend utiliza as APIs Django/DRF do repositório `P6-SGGD-Back`; os dados operacionais, as permissões e as regras de negócio **não são definidos no React**.

## O que o sistema oferece hoje

| Área | Funcionalidades | Perfil |
| --- | --- | --- |
| Visão geral | Painel operacional com estados e progresso das tarefas de coleta | Registrador / Homologador |
| Painel do Configurador | Contadores reais de usuários, unidades, distritos e normativa; progresso por Registrador e atalhos para os cadastros | Configurador |
| Períodos | Abertura e encerramento das competências mensais | Configurador |
| Atribuições | Designação de unidades ou distritos aos Registradores | Configurador |
| Usuários | Consulta de contas e criação/gestão restrita de Registradores e Consultadores | Configurador |
| Unidades e distritos | Consultas de registros do Cadastro e pessoas avaliadas com responsabilidade vigente | Configurador |
| Pessoas avaliadas | Cadastro de gestores, supervisores e coordenadores | Configurador |
| Responsabilidades | Associação entre pessoa, unidade/distrito, categoria e vigência | Configurador |
| Normativa | Consulta da CAM 1.2, categorias, indicadores, subindicadores, pesos e regras | Configurador |
| Coleta | Navegação **período → distrito → unidade → indicador**, preenchimento de subindicadores, rascunhos e envio | Registrador |
| Homologação | Revisão de dados enviados, aprovação ou devolução justificada | Homologador |

O tipo de unidade determina a **categoria de avaliação da unidade**. Para gestores distritais, a categoria vem da responsabilidade cadastrada (`GG`, `SNA`, `SNB1` ou `SNB2`). Pessoas avaliadas **não são necessariamente contas de login**.

Os indicadores e campos apresentados ao Registrador são definidos pelo backend de acordo com a competência, os vínculos e a Normativa. Indicadores ainda não aferíveis aparecem como **indisponíveis**; não são convertidos automaticamente em nota zero.

## Como executar localmente

**Requisitos:** Node.js compatível com as versões do `package.json`, npm e backend Django funcional em `http://127.0.0.1:8000`.

No PowerShell, dentro de `P6-SGGD-Front`:

```powershell
npm ci
npm run dev
```

Abra o endereço apresentado pelo Vite no terminal. O arquivo `vite.config.ts` faz o proxy de `/api` para `http://127.0.0.1:8000` durante o desenvolvimento. O projeto utiliza `HashRouter`, então as páginas aparecem com `#/` na URL.

Para conferir alterações:

```powershell
npm run lint
npm run build
```

`npm run build` executa a verificação TypeScript e o build de produção em `dist/`; `npm run preview` permite visualizar o build.

## Autenticação e permissões

- Login por **e-mail e senha** usando sessão Django e token CSRF.
- A API `/api/auth/me/` informa o usuário, os papéis e as permissões vigentes.
- Menus são filtrados por permissões em `src/config/navegacao.ts`; o **backend** é quem efetivamente autoriza cada operação.
- O Configurador **não precisa de `is_staff=True` nem de acesso ao Django Admin** para usar suas telas. Ele não pode criar superusuários ou conceder a si mesmo privilégios administrativos.

## Estrutura do frontend

```text
src/
├── App.tsx                 # Rotas e proteção de acesso
├── components/             # Navegação, cabeçalho, layout e estados
├── config/navegacao.ts    # Itens de menu e permissões
├── context/AppContext.tsx  # Sessão do usuário
├── pages/                  # Dashboards, cadastros, coleta e homologação
├── services/               # Clientes da API Django
├── index.css               # Estilos globais, tokens e componentes visuais
└── main.tsx
```

### Padrões de interface

- **Verde:** homologado; **violeta:** enviado; **azul:** em andamento; **vermelho:** devolvido; **cinza:** não iniciado ou indisponível.
- Os estados sempre aparecem com **texto além da cor**.
- Formulários e páginas consultam dados reais via `src/services/`; não há fluxo operacional sustentado por mocks.
- Os cards do painel do Configurador abrem as listas reais de usuários, unidades, distritos e normativa.

## Limitações assumidas no protótipo

- A **Apuração** ainda não está integrada ao frontend: homologar dados **não significa calcular automaticamente a nota do gestor**.
- Regras divergentes ou incompletas da CAM 1.2 são sinalizadas como pendentes/indisponíveis.
- Atribuições de coleta ainda não possuem vigência específica por competência; isso deve ser revisto antes de uso operacional.
- A homologação por equipe/distrito ainda precisa de controle granular de abrangência conforme o fluxo institucional.
- Não há integração automática com sistemas externos da SESAU nem cálculo monetário da gratificação.

## Segurança e compartilhamento

Não envie `.env`, senhas, banco de dados, `.git/`, `node_modules/` ou `dist/` em ZIPs para revisão. Mantenha o backend em ambiente de desenvolvimento e não use dados pessoais reais para testar sem a devida autorização.

**Última revisão documental:** 16/11/2026. Este README descreve a implementação, não certifica a vigência normativa da CAM 1.2.
