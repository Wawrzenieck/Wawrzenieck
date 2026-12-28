# TV Launcher — telas iniciais da TV da sala e da TV box

Tudo o que é preciso para modificar, compilar e instalar as duas telas iniciais.

| Pasta | O que é |
|---|---|
| `tv-sala/` | Código completo do **Free My TV** personalizado da TV TCL da sala: tema de Natal, tema de vidro, clima de Murici e Maceió, recomendações do Stremio. |
| `tv-box-sogra/` | Código completo do **Natal em Família**, a tela inicial do box RK322x (fotos, neve, YouCine, SmartTube, clima de Murici). |
| `apks/` | Os apps exatamente como estão instalados hoje (servem de backup). |
| `referencias/` | A imagem de referência da tela de Natal e os recortes (gorro, gorro com neve, ícone do clima). |
| `tv-sala-fundo/` | Imagem de fundo e ícone do clima que ficam guardados na TV (não vão dentro do app). |
| `chaves/` | A chave de assinatura `freemytv.keystore`. **Não apague nem compartilhe.** |
| `scripts/` | Atalhos para Windows: compilar, instalar, tirar print, limpar a TV. |

## 1. Preparar o PC (uma vez só)

1. **Git for Windows** (traz o Git Bash): https://git-scm.com/download/win
2. **JDK 17** (Temurin): https://adoptium.net/temurin/releases/?version=17
   Use o 17: com o JDK 21 o `d8` dá erro.
3. **Android SDK**, só as ferramentas de linha de comando (sem Android Studio):
   - Baixe "Command line tools only" em https://developer.android.com/studio#command-line-tools-only
   - Extraia para `C:\Android\cmdline-tools\latest\` (precisa ficar `...\latest\bin\sdkmanager.bat`)
   - No CMD: `C:\Android\cmdline-tools\latest\bin\sdkmanager.bat --sdk_root=C:\Android "build-tools;34.0.0" "platforms;android-34" "platform-tools"`
4. Abra `scripts\ambiente.bat` e confira os caminhos e os IPs da TV e do box. O instalador do JDK cria uma pasta
   com a versão no nome (por exemplo `C:\Program Files\Eclipse Adoptium\jdk-17.0.13.11-hotspot`): use essa.

Os scripts de compilar usam o Git Bash por baixo (`scripts\compilar.sh` chama o `build.sh` de cada projeto).
Os dois builds foram testados no Linux; no Windows eles seguem o mesmo caminho que o Free My TV original já
suporta, mas ainda não foram rodados aí.

## 2. Mudar a TV da sala (`tv-sala/`)

A tela de Natal é uma página web dentro do app:

| Arquivo | O que muda |
|---|---|
| `app/assets/natal/index.html` | Estrutura: cabeçalho, menu lateral, ícones |
| `app/assets/natal/natal.css` | Visual: posições, tamanhos, cores, animações |
| `app/assets/natal/natal.js` | Comportamento: navegação pelo controle, fileiras, ordem dos apps (`APP_ORDER`), clima, recomendações |
| `app/assets/natal/cap.png`, `hat.png` | Gorro com neve dos apps e gorro do menu |
| `app/assets/lago/` | Tela "Lago" (a atual): `index.html`, `lago.css`, `lago.js`; `bg-<hora>.jpg` é o lago (amanhecer, dia, pordosol, noite; troca sozinho pelo nascer e pôr do sol de Murici) e `fg-<hora>.png` são só as pedras, desenhadas por cima do relógio (efeito de profundidade). Ordem do dock: `DOCK` em `lago.js`. Versículos e mensagens do dia: `mensagens.js` (edite à vontade). Clima: `clima.js` (ícones animados e o painel da semana, que abre ao clicar no clima) |
| `app/assets/glass/` | O tema de vidro (pôr do sol) |
| `app/src/io/freemytv/GlassHome.java` | A ponte entre a página e o Android (`window.TV`): lista de apps, abrir app, clima, Stremio |
| `config.properties` | Cidades, idioma, tema (`home_style=lago`, `natal`, `glass` ou `classic`) |

- `MUDANCAS-murici-maceio.patch` mostra tudo o que foi mudado em relação ao Free My TV original
  (base: `simbasjungles/free-my-tv` @ `a9e10278`, v1.3.0, licença MIT).
- A chave do TMDB não está em lugar nenhum: sem ela, as recomendações vêm do Stremio (que é o que está em uso).
  Se quiser usar TMDB, coloque `tmdb_key=` no `config.properties`, que nunca deve ir para o GitHub.

Depois de editar: `scripts\compilar-sala.bat`, depois `scripts\instalar-sala.bat`.

## 3. Mudar o box da sogra (`tv-box-sogra/`)

- Página: `app/assets/web/index.html`, `natal.css` e `natal.js`.
- Java: `app/src/io/natal/home/MainActivity.java`.
- As fotos ficam só no box, em `/sdcard/Android/data/io.natal.home/files/fotos/`.

Depois de editar: `scripts\compilar-box.bat`, depois `scripts\instalar-box.bat`.

## 4. Conectar na TV

O roteador de casa isola os aparelhos (AP isolation). Por isso, PC e TV precisam estar na **mesma rede do
hotspot do celular**. Na TV, a depuração precisa estar ligada (Configurações > Sistema > Opções do desenvolvedor).
O IP muda a cada conexão: veja em Configurações > Rede e coloque em `scripts\ambiente.bat`.

Por segurança, **desligue a depuração** quando terminar.

## 5. Voltar atrás

- App anterior: instale o APK de `apks\` (`adb install -r -d apks\FreeMyTV.apk`).
- Tela original da TCL: no Free My TV, Configurações > "Original".
- Um app de sistema removido: `adb shell cmd package install-existing <pacote>`.
