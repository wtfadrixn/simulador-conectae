# Simulador de Orçamentos da Conectaê (PWA)

**Aplicação publicada:** [simulador-conectae.vercel.app](https://simulador-conectae.vercel.app/)

Ferramenta para orçar landing pages, instalável e usável offline. Horas estimadas = soma de quantidade × horas por unidade. Custo interno = horas × custo por hora + extras. Preço sugerido = custo ÷ (1 − margem/100), arredondado para cima ao centavo. O cálculo é feito em centavos e **fica antes de taxas e impostos**. Os valores iniciais são exemplos editáveis.

## Funcionalidades

- Configuração de itens, quantidades e horas estimadas por unidade.
- Cálculo de custo interno, margem e preço sugerido.
- Geração de uma proposta editável para copiar e enviar ao cliente.
- Histórico local de orçamentos e registro posterior das horas reais.
- Instalação como aplicativo no computador, Android e iPhone.
- Funcionamento offline por meio de service worker.
- Interface responsiva e acessível, sem dependências externas.

O projeto é uma aplicação web estática: não possui servidor, banco de dados, conta de usuário ou serviço de análise. Os orçamentos ficam somente no `localStorage` do navegador utilizado.

Conferência: 14 h a R$ 70,00 + R$ 100,00 de extras, margem 25% → custo R$ 1.080,00, preço R$ 1.440,00.

## Abrir no Windows
Com Python 3 instalado, extraia o ZIP e dê dois cliques em `iniciar.bat` (ou rode `python servidor.py`). Abre em http://127.0.0.1:8765. Deixe o terminal aberto.

## Instalar
- **Chrome/Edge (Windows, Android):** botão **Instalar app** no cabeçalho, ou o ícone de instalar na barra de endereço.
- **iPhone (Safari):** o Safari não tem botão nativo. Com o app aberto em uma aba, o cabeçalho mostra **Como instalar no iPhone**, que abre este passo a passo: (1) abra o simulador no Safari; (2) toque em Compartilhar → **Adicionar à Tela de Início**; (3) se aparecer "Abrir como App da Web", ative a opção e toque em Adicionar. A orientação some no app instalado (`display-mode: standalone` ou `navigator.standalone`) e quando o navegador oferece o botão nativo **Instalar app**.

## Publicar como site estático
Envie os arquivos para qualquer hospedagem **HTTPS** (GitHub Pages, Netlify etc.), na raiz ou em subdiretório. Todos os caminhos são relativos. `servidor.py` e `iniciar.bat` são opcionais na publicação. Service worker e instalação exigem HTTPS ou localhost.

### Vercel

O repositório inclui `vercel.json` com cabeçalhos de segurança e revalidação obrigatória do service worker. Não são necessárias variáveis de ambiente ou etapas de build: conecte o repositório à Vercel e publique a raiz como site estático.

## Tecnologias

- HTML semântico
- CSS responsivo
- JavaScript nativo
- Progressive Web App: Web App Manifest e Service Worker
- `localStorage` para persistência local

## Atualizações
Ao publicar nova versão, altere `VERSION` em `sw.js` e o `?v=` em `index.html`. O app mostra "Nova versão disponível" e só recarrega ao clicar em **Atualizar agora**. O `localStorage` é preservado.

## Histórico e dados
O histórico usa `localStorage` na chave `conectae-orcamentos-v1`, **por navegador e por origem**: a instalação local (127.0.0.1) e a URL publicada têm históricos separados. Limpar dados do site apaga o histórico. Cada registro guarda id, projeto, escopo (itens), horas estimadas, custo, preço e horas reais (`actual`). Registre as horas reais após cada entrega: serão comparadas com a estimativa atual em um futuro modelo de Machine Learning, com projetos separados do treino.

## Logo e ícones
O cabeçalho usa `logo.png` (logo oficial recortada, proporção original, texto branco sobre fundo grafite). Os ícones em `icons/` vêm do favicon oficial: 192, 512, maskable (símbolo na área segura) e apple-touch-icon. Ao trocar qualquer asset, aumente `VERSION` em `sw.js` e o `?v=` em `index.html`.
