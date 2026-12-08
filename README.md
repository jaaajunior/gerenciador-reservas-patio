# Gerenciador de Reservas – Exposições no Pátio

Módulo web para registrar, gerenciar e emitir documentos PDF de reservas de mesas, suportes de banner, toalhas, tomadas, cadeiras e demais materiais usados em exposições no pátio institucional.

Funciona **100% no navegador** (HTML, CSS e JavaScript puros): sem backend, sem servidor e sem banco de dados externo. Pronto para o **GitHub Pages**.

## Funcionalidades

- **Cadastro de reservas**: solicitante (área, curso opcional e modalidade: Presencial, Semipresencial ou EAD), dados da exposição, horários de realização, montagem e desmontagem, materiais padrão e materiais personalizados adicionados na hora.
- **Gerenciamento**: listagem com protocolo automático, filtros por data, solicitante e situação; visualizar, editar, excluir (com confirmação) e gerar PDF.
- **Situações**: Pendente, Aprovada, Concluída, Cancelada.
- **Painel**: total de reservas, pendentes, aprovadas, próximas exposições e lista das próximas atividades.
- **PDF individual (A4)**: um único arquivo com duas vias, a **Via do Solicitante** e a **Via da Administração**, com termo de responsabilidade e campos de assinatura, datas de retirada e devolução e observações. Quando há muitos materiais, a tabela continua na página seguinte com cabeçalho de continuação.
- **Relatório consolidado em PDF (A4 paisagem)**: todas as reservas ou um período escolhido, em ordem cronológica e agrupadas por mês, com indicadores no topo.
- **Identificação institucional** configurável (nome da instituição e setor), exibida nos PDFs.

## Manual de utilização

O manual ilustrado está em [`manual.html`](manual.html). Ele também pode ser aberto pelo menu lateral do sistema e impresso ou salvo em PDF pelo botão no topo da página.

## Armazenamento

Os registros ficam no `localStorage` do navegador. Eles continuam lá depois de fechar o navegador, mas **existem apenas naquele navegador e naquele computador**. Se você limpar os dados de navegação, os registros serão apagados.

Os protocolos (`RP-0001/2026`, `RP-0002/2026`, …) são sequenciais e nunca são reutilizados, nem depois de uma exclusão. Gerar um PDF não altera os dados.

## Publicação no GitHub Pages

1. Envie os arquivos para a branch `main` do repositório.
2. No GitHub, abra **Settings → Pages → Build and deployment**, escolha **Deploy from a branch**, depois `main` e `/ (root)`.
3. O site ficará disponível em `https://<usuário>.github.io/<repositório>/`.

Para testar localmente, basta abrir o `index.html` no navegador.

## Estrutura

```
index.html          interface (painel, reservas, formulário, relatório)
manual.html         manual de utilização ilustrado
img/manual/         capturas de tela usadas no manual
css/styles.css      estilos (paleta azul e verde)
js/storage.js       persistência em localStorage e protocolos
js/pdf.js           geração dos PDFs (duas vias e relatório consolidado)
js/app.js           lógica da interface
vendor/             jsPDF 2.5.2 e jsPDF-AutoTable 3.8.4 (licença MIT), incluídos no projeto
```
