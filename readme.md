# 📈 Radar de Dividendos & Carteira B3

Aplicação web desenvolvida para acompanhamento de cotações em tempo real da B3, projeção de renda passiva e monitoramento de **Data Com** de ações e Fundos Imobiliários, com integração direta ao Google Agenda.

---

## 🚀 Funcionalidades Implementadas

* **Cobertura Completa da B3 (1.000+ ativos):** Integração com a rota `/api/available` da [Brapi](https://brapi.dev) com sistema de cache inteligente de 7 dias via `localStorage` e autocomplete nativo (`<datalist>`).
* **Contorno da Limitação da API Gratuita (Fluxo Híbrido):** Como o plano gratuito da Brapi disponibiliza apenas a cotação atual (`/api/quote/`) e restringe o histórico de proventos, o sistema busca o preço em tempo real e solicita ao usuário o valor do dividendo por cota e a frequência de pagamento para calcular a projeção de renda mensal e anual.
* **Radar de Data Com + Google Agenda (User Story):**
  * Banner de alerta urgente automático para ativos com **Data Com** nos próximos 7 dias.
  * Geração dinâmica de URLs para adicionar lembretes da Data Com diretamente no **Google Calendar** (tanto no banner de alerta quanto diretamente na tabela da carteira).
* **Persistência Local:** Armazenamento automático da carteira no navegador (`localStorage`), sem necessidade de banco de dados externo para uso pessoal.

---

## 🛠️ Tecnologias e Decisões de Arquitetura

* **Front-end:** HTML5, CSS3, Bootstrap 5 e JavaScript (Vanilla ES6+).
* **Consumo de API REST:** `Fetch API` com tratamento de erros e gerenciamento de cache local para evitar requisições excessivas (*Rate Limiting*).
* **Segurança de Credenciais (Client-Side):** Separação da chave `BRAPI_TOKEN` no arquivo `config.js` (ignorado pelo Git) com modelo público em `config.example.js` e fallback via `localStorage` para suporte a hospedagem estática (como GitHub Pages).

---

## 📂 Estrutura de Pastas

```text
├── css/                # Arquivos de estilização do Bootstrap 5
├── js/                 # Scripts do Bootstrap 5
├── index.html          # Estrutura da interface, alertas e tabela da carteira
├── script.js           # Lógica de negócios, integração Brapi, cache e Google Agenda
├── config.example.js   # Modelo público de configuração do token da API
├── config.js           # Arquivo local com o token real (ignorado no .gitignore)
├── .gitignore          # Regras de exclusão do Git
└── README.md           # Documentação do projeto
```

---

## ⚙️ Como Executar o Projeto Localmente

1. **Clone o repositório:**
   ```bash
   git clone https://github.com
   cd radar-dividendos
   ```

2. **Configure o Token da API Brapi:**
   * Crie uma conta gratuita em [brapi.dev](https://brapi.dev) e copie seu token.
   * Duplique o arquivo `config.example.js` e renomeie a cópia para `config.js`.
   * Cole seu token no arquivo `config.js`:
     ```javascript
     const CONFIG = {
         BRAPI_TOKEN: "SEU_TOKEN_AQUI"
     };
     ```

3. **Abra a aplicação:**
   * Abra o arquivo `index.html` diretamente no navegador ou utilize a extensão **Live Server** no VS Code.

---

## 📋 Backlog / Próximas Evoluções

- [ ] **Backup de Dados:** Exportar e importar a carteira em formato `.json`.
- [ ] **Tributação:** Cálculo automático de retenção de 15% de IR na fonte para proventos cadastrados como JCP (Juros sobre Capital Próprio).
- [ ] **Gráficos:** Visualização da distribuição da carteira por tipo de ativo (Ações vs. FIIs).
- [ ] **Back-end / Automação:** Criação de API própria para atualização automática de histórico de dividendos e Datas Com.

---

## 👨‍💻 Autor

Desenvolvido por **João Bordinhon** como projeto prático de Engenharia de Software e Desenvolvimento Web.
