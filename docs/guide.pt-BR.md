# Guia do Orbit Live

[Início](../README.pt-BR.md) · [English guide](guide.md)

## Instalação

Use o Windows 11 x64. O instalador e o ZIP portátil incluem o recurso de celular a partir da versão 1.1. Não é preciso instalar Node.js nem outro aplicativo de transmissão.

1. Na [página de versões](https://github.com/carbiecarbie/orbit-live/releases/latest), baixe o instalador ou o ZIP portátil. As versões não têm assinatura digital. Confira o hash SHA-256 publicado antes de executar.
2. Instale normalmente ou extraia o ZIP inteiro e execute **Orbit Live.exe**. As duas opções compartilham as preferências da conta do Windows. A versão portátil também grava dados no perfil do usuário.
3. O Orbit abre em português se o Windows estiver em português, e em inglês nos demais idiomas. Para fixar um deles, use **Configurações → Geral → Idioma da interface**. Sem chave salva, o Orbit abre na aba **Celular** no primeiro uso. Se você já usava uma chave, encerre a sessão e selecione **Celular**. O programa lembra a última aba escolhida.

O Orbit segue o tema claro ou escuro do Windows. Para fixar um deles, use **Configurações → Geral → Aparência**.

## Modo Celular

![Como conectar](images/phone-pt.png)

1. Conecte o celular ao Wi-Fi de casa. O PC pode estar no cabo, no mesmo roteador. Em **Celular**, confira a **Rede do PC** e clique em **Mostrar QR Code**. Escaneie com a câmera do celular e abra o link no Chrome ou Safari. O código vale por dez minutos.
2. Compare os seis dígitos nos dois aparelhos. Se forem diferentes, desconecte. Se coincidirem, clique em **É igual, continuar**. Escolha uma janela para preservar a privacidade dos outros aplicativos ou um monitor inteiro. Confira a imagem no celular.
3. **Deixe o navegador fora da tela cheia.** No aplicativo oficial do ChatGPT, ative **Configurações → Voz → Conversas em segundo plano**. Inicie uma conversa por voz e toque em **+ → Compartilhar tela**. Se possível, selecione só o navegador. Se for compartilhar o celular inteiro, oculte notificações e aplicativos privados.
4. Volte ao navegador, vire o celular de lado, toque no vídeo e em **Deitar**. Para ler em pé, escolha **Preencher** e arraste para os lados. **Inteira** mostra tudo. Afaste os dedos para ampliar. Fale e ouça pelo celular.
5. No Orbit, **Trocar janela** muda a imagem. Ocultar o Orbit mantém a transmissão ativa. Clique em **Desconectar** para encerrar o envio do PC. Pare também o compartilhamento e a voz no ChatGPT.

Seu plano precisa oferecer [compartilhamento de tela pelo ChatGPT](https://help.openai.com/en/articles/20001274-chatgpt-voice). Valem os limites da sua conta. O Orbit envia apenas vídeo a um celular por WebRTC. A página e o pareamento usam HTTP local. Use uma rede de confiança, pois alguém capaz de alterar o tráfego local poderia modificar a página. Não exponha a porta à internet. O celular compartilha sua tela com o ChatGPT separadamente. O Orbit não acessa sua conta, não usa a API nesse modo e não oferece controle remoto.

**Se o link não abrir**, cancele, confira a rede selecionada e gere outro QR Code. Evite redes de convidados. Confira se o firewall do Windows permite o Orbit na rede de confiança. O aplicativo não modifica o firewall. Se o navegador sumir do seletor no Android, saia da tela cheia e abra a lista outra vez. Se o celular suspender a conexão, gere outro código.

## Modo API da OpenAI

1. Selecione **Voz no PC** para usar o microfone e o áudio do PC, os perfis e a webcam opcional. Em **Privacidade**, cadastre sua [chave de projeto](https://platform.openai.com/api-keys) com acesso ao GPT-Live e cobrança ativa. Use a janela nativa do Windows, que requer .NET Framework 4.x. Salvar a chave não inicia cobranças.
2. Confira **Áudio** e **Vídeo**, defina o orçamento e clique em **Salvar alterações**. Selecione o perfil, use **Começar a falar**, confirme o microfone e fale. Os controles e preços a seguir se aplicam à API.

## Durante a chamada

Uma tecla amarela está ligada. As luzes **Ouvindo**, **Falando** e **Vendo** acendem quando o microfone está aberto para o Orbit, quando ele responde e quando uma imagem está sendo enviada. Na pausa e na espera, as teclas das fontes escolhidas perdem o brilho.

| Controle | O que acontece |
| --- | --- |
| Microfone | Liga ou silencia sua voz. O microfone permanece aberto e o custo pode continuar. |
| Câmera | Liga ou libera a webcam. A tela continua compartilhada se já estiver ativa. |
| Tela | Mostra miniaturas das janelas e dos monitores para você escolher. Nada é enviado antes da escolha. Com a tela ligada, encerra o compartilhamento. O áudio do sistema fica de fora. Fechar a janela escolhida nunca expõe o monitor inteiro. |
| Nome da janela, ao lado de **Vendo** | Permite escolher outra fonte sem encerrar a conversa. Cancelar mantém a anterior. |
| Interromper | Silencia a reprodução e pede ao modelo que aguarde. Fale novamente ou use Ouvir para retomar. Uma tarefa delegada pode continuar. |
| Pausar | Silencia a entrada e a saída locais e suspende o envio de vídeo. Os dispositivos continuam abertos e a sessão pode gerar custos. |
| Encerrar | Libera os dispositivos, pede o encerramento à OpenAI e aguarda o consumo final. |
| Setas diagonais | Alternam a janela compacta sempre visível. |
| Lixeira | Limpa a transcrição local e o texto disponível para reconexão. O que já chegou à OpenAI permanece sujeito às políticas do serviço. |

Falar enquanto o assistente responde é uma forma natural de interrompê-lo. Se ouvir eco, experimente fones de ouvido.

Ao minimizar ou fechar a janela, a sessão pode continuar na bandeja. O ícone da bandeja é uma tecla azul. Ela fica amarela quando há dispositivos abertos, mesmo com o microfone silenciado ou o vídeo suspenso. Passe o mouse sobre ele para ver o estado. Clique com o botão direito para abrir, ocultar ou sair. O botão **Sair**, em Configurações, também encerra o programa.

## Perfis e iniciativa

Escolha Jogos, Programação, Aprendizado ou Casual. É possível criar, duplicar, editar, excluir e restaurar perfis. Use **Salvar alterações** para confirmar. Voltar descarta edições pendentes. O idioma da interface muda imediatamente. Voz, instruções do perfil, raciocínio e economia entram em vigor na próxima chamada.

A iniciativa vai de **Sob demanda** a **Expressiva**. Ela orienta a frequência de comentários sem garantir um intervalo fixo. A prontidão ajusta a rapidez com que o modelo responde durante pausas. As instruções orientam o assistente a tratar gestos e expressões como pistas ambíguas.

No modo econômico, a espera automática começa após 20 segundos sem transcrição por padrão. Escolha de 5 a 60 segundos. Um limiar de ativação maior exige fala mais clara. A captura permanece aberta, mas o envio de vídeo é suspenso durante a espera. Só a voz desperta a sessão. Se quiser comentários durante períodos longos de silêncio, desative a economia antes de iniciar.

## Vídeo e dispositivos

Comece com voz e adicione tela, câmera ou ambas. A [conexão WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live#share-video) transmite uma faixa de vídeo H.264. A câmera sozinha ou a tela sozinha podem ser enviadas diretamente. Para espelhamento ou composição, o aplicativo desenha a imagem localmente. O retorno do modelo é em voz e texto.

A prévia exibe a fonte enviada antes da codificação. O modelo pode perder gestos rápidos ou detalhes pequenos. Amplie textos e mantenha o objeto visível enquanto fala. Imagens recentes podem permanecer no contexto após o fim do compartilhamento.

- A configuração inicial é 1280 pixels de largura e 10 quadros por segundo. Os ajustes vão de 640 a 2560 pixels e de 2 a 30 quadros por segundo. A rede e o dispositivo podem limitar a qualidade real.
- A câmera ocupa inicialmente 27% da largura. Escolha de 12% a 55% em qualquer canto. O formato é preservado e o espelhamento afeta a imagem enviada.
- Listar dispositivos não inicia captura. Ao trocar uma entrada ativa, autorize a nova fonte. Se a troca falhar, confira os indicadores. A fonte anterior pode continuar ativa.
- Em **Atalhos**, pressione Ctrl, Alt ou Shift com uma letra, número ou tecla de função. Backspace remove a combinação. Os atalhos começam desativados. Jogos em tela cheia exclusiva podem bloquear captura, atalhos e sobreposição. Experimente o modo sem bordas.

## Custos e limites

Valores em dólares conforme a [tabela da OpenAI](https://developers.openai.com/api/docs/pricing#live-session-duration) consultada em dezembro de 2026. Confira a tabela atual antes de definir limites.

| Estado | Por minuto | Por hora |
| --- | ---: | ---: |
| Voz ativa | US$ 0,05 | US$ 3,00 |
| Voz com vídeo | US$ 0,07 | US$ 4,20 |
| Espera | US$ 0,02 | US$ 1,20 |

O preço de vídeo já inclui a voz. Dez minutos de voz ativa, quatro deles com vídeo, mais cinco de espera somam US$ 0,68 antes da delegação. Resolução e frequência afetam o desempenho e a rede. A cobrança do vídeo é por duração.

A [inicialização do WebRTC](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live) antecipa 15 segundos, descontados do tempo faturado. Cada nova conexão tem sua própria inicialização. O relógio local pode diferir do tempo faturável.

| Raciocínio por milhão de tokens em USD | Entrada | Cache | Saída |
| --- | ---: | ---: | ---: |
| gpt-6-luna | 0,10 | 0,01 | 0,50 |
| gpt-6-sol | 2,00 | 0,20 | 10,00 |
| gpt-6.3-astra | 8,00 | 0,40 | 40,00 |

Luna é a opção inicial. A [delegação](https://developers.openai.com/api/docs/guides/live-delegation) pode incluir imagens e continuar durante a conversa. Não há busca na web ou ferramentas para controlar o computador. O Orbit separa a entrada em cache e conta cada resposta uma vez. A saída inclui raciocínio.

Em **Orçamento**, defina um limite por sessão e outro por dia. Zero desativa o limite. Para receber avisos em 70% e 90%, use `70,90`. Há também um aviso em 100%. A contagem diária reinicia à meia-noite local. Reconectar pela interface mantém o gasto acumulado da sessão.

O encerramento automático usa estimativas. Eventos atrasados, tarefas em andamento e falhas podem causar gastos além do limite. O aplicativo usa totais cumulativos da API, tempo local de vídeo e consumo informado pelo modelo delegado. Não inclui impostos, outros aplicativos ou preços personalizados. Confira o [painel da OpenAI](https://platform.openai.com/usage).

## Privacidade e recuperação

A chave passa pela janela nativa e é protegida pelo Windows. O perfil em `%APPDATA%\orbit-live` contém preferências, histórico financeiro, credencial criptografada e dados internos do aplicativo. Não coloque segredos nas instruções, que são salvas como texto comum. Remover a chave localmente não a revoga na OpenAI.

O aplicativo não grava áudio, imagens, vídeo ou texto da conversa. O serviço recebe as fontes autorizadas e as instruções. A configuração usa `store: false`. Consulte as [políticas da OpenAI](https://developers.openai.com/api/docs/guides/your-data).

A conexão pode se recuperar de falhas breves. Após um encerramento confirmado por falha ou expiração, **Reconectar** pode enviar até 12 trechos recentes, limitados a 1.200 caracteres cada, com autorização. Imagens e tarefas em andamento não são restauradas. Limpe a transcrição para começar do zero. Se o consumo final não for confirmado, confira o painel antes de iniciar outra sessão.

## Solução de problemas

- **Erro de acesso** — confira chave, permissões do projeto, cobrança e limites da API.
- **Dispositivo ausente** — confira as permissões do Windows, feche programas concorrentes e clique em Atualizar.
- **Sem resposta** — confira a saída de áudio e o microfone. Reduza o limiar de ativação para a próxima conversa.
- **Sem imagem** — confira a prévia, o estado de espera e os bytes enviados em Diagnóstico. Janelas minimizadas e conteúdo protegido podem ficar pretos.
- **Configurações inválidas** — preserve a pasta de dados antes de investigar os arquivos JSON.

## Desenvolvimento

Use Windows 11 x64, Node.js 24 com npm, Windows PowerShell e o compilador C# do .NET Framework. O Electron cuida da janela e da mídia. O processo principal gerencia credenciais, conexão de controle, bandeja, atalhos e orçamento. O renderizador isolado negocia a mídia e compõe a câmera sobre a tela. A base é o [exemplo oficial](https://github.com/openai/openai-agents-js/tree/4691edd0b5b2df4ac275c9f63c413a774be4a96a/examples/live).

~~~powershell
npm ci
npm start
~~~

Encerre a instância de desenvolvimento antes de empacotar. Os testes locais usam dados isolados e dispensam chave.

~~~powershell
npm test
npm run test:desktop
npm run test:phone
npm run test:devices
npm run test:language
npm run test:session
npm run test:transport
npm run test:performance
npm audit --omit=dev
npm run dist
npm run test:package
~~~

O instalador e a pasta do executável ficam em `release`. Consulte os [resultados de verificação](verification.pt-BR.md) e o [mapa do código](guide.md#architecture-and-provenance).
