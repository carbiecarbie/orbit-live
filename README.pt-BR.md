<div align="center">

<img src="docs/images/orbit.png" width="84" alt="">

# Orbit Live

**Mostre uma janela do Windows ao ChatGPT pelo celular ou converse no PC pela API da OpenAI.**

[English](README.md) · **Português (Brasil)**

[**Baixar o instalador**](https://github.com/carbiecarbie/orbit-live/releases/latest/download/Orbit-Live-Setup.exe) &nbsp; · &nbsp; [Versão portátil](https://github.com/carbiecarbie/orbit-live/releases/latest/download/Orbit-Live-Portable-x64.zip) &nbsp; · &nbsp; [Notas da versão](https://github.com/carbiecarbie/orbit-live/releases/latest)

<img src="docs/images/conversation-pt.png" width="860" alt="Conversa por voz sobre um erro de código, com a janela compartilhada, a transcrição e a estimativa de custo">

<sub>Voz no PC com o perfil Programação. O Orbit segue o tema claro ou escuro do Windows.</sub>

</div>

O Orbit Live é um aplicativo independente para Windows baseado no [exemplo de GPT-Live da OpenAI](https://github.com/openai/openai-agents-js/tree/main/examples/live). As duas opções vêm no mesmo download. O Orbit lembra a última que você usou.

## Celular · sem chave de API

![Como conectar o celular no Orbit Live](docs/images/phone-pt.png)

1. Abra o Orbit no Windows 11 x64. Vá para a aba **Celular**. Use o Wi-Fi de casa no celular. O PC pode estar no cabo, no mesmo roteador.
2. Clique em **Mostrar QR Code**, escaneie com a câmera do celular e abra o link no Chrome ou Safari.
3. Compare os seis dígitos. Só se forem iguais, clique em **É igual, continuar** e escolha uma janela ou monitor.
4. No ChatGPT do celular, ative **Configurações → Voz → Conversas em segundo plano**. Inicie uma conversa por voz e toque em **+ → Compartilhar tela**. No Android, selecione o navegador **antes de entrar em tela cheia**.
5. Volte ao navegador, vire o celular de lado, toque no vídeo e em **Deitar**. Fale e ouça pelo celular. Ao terminar, pare o compartilhamento no ChatGPT e clique em **Desconectar** no Orbit.

Use uma rede de confiança. O Orbit envia apenas o vídeo. É preciso ter [compartilhamento de tela na voz do ChatGPT](https://help.openai.com/en/articles/20001274-chatgpt-voice). Valem os limites do seu plano. O navegador recebe a imagem sem precisar instalar outro app. [Ajuda e privacidade](docs/guide.pt-BR.md#modo-celular)

## API da OpenAI · voz no computador

**O consumo da API é cobrado à parte da assinatura do ChatGPT.** Selecione **Voz no PC** para usar perfis, webcam, microfone, transcrição e orçamento no PC.

1. Execute o instalador ou extraia todo o ZIP portátil e abra **Orbit Live.exe**. As duas versões exigem Windows 11 de 64 bits e ainda não têm assinatura digital.
2. O aplicativo abre em português se o Windows estiver em português, e em inglês nos demais idiomas. Para fixar um deles, use **Configurações → Geral → Idioma da interface** (em inglês, **Settings → General → Interface language**).
3. Clique em **Adicionar chave da API** e informe uma [chave de projeto](https://platform.openai.com/api-keys) com cobrança ativa e acesso ao GPT-Live na janela do Windows.
4. Em **Configurações → Orçamento**, experimente um limite de US$ 1 por sessão e mantenha o encerramento automático ligado. Zero significa sem limite.
5. Escolha um perfil, clique em **Começar a falar**, autorize o microfone e fale. A câmera e o compartilhamento de tela começam desligados.

A voz inicial é Bossa. Em instalações novas, a conversa começa em português brasileiro se o Windows estiver em português, e em inglês nos demais idiomas. Você pode mudar isso em **Assistente → Idioma da conversa**.

## Quando você precisa da tela inteira

<img align="right" src="docs/images/compact-pt.png" width="340" alt="Janela compacta com controles de voz, câmera e tela">

Clique nas setas diagonais para deixar os controles à vista sobre o jogo ou editor. Se preferir, configure atalhos globais e minimize o Orbit para a bandeja do Windows.

**Fechar a janela mantém a chamada ativa.** Para parar a captura, use **Encerrar**. Para sair do aplicativo, clique com o botão direito no ícone da bandeja e escolha **Sair do Orbit Live**.

<br clear="both">

## Do seu jeito

| [Perfis do assistente](docs/images/profiles-pt.png) | [Controle de gastos](docs/images/budget-pt.png) |
| --- | --- |
| ![Voz, iniciativa e tempo de resposta](docs/images/profiles-pt.png) | ![Limites por sessão e por dia](docs/images/budget-pt.png) |
| Comece com Jogos, Programação, Aprendizado ou Casual. Escolha a voz, o momento de responder e o modelo que resolve as perguntas mais difíceis. | Acompanhe os custos estimados, configure avisos e consulte sessões anteriores sem guardar transcrições. |

**Tela e câmera juntas.** O Orbit coloca a câmera em um canto da tela e transmite uma única faixa de vídeo. Você pode mover, redimensionar ou espelhar a câmera. A prévia mostra a composição enviada. Textos pequenos e gestos rápidos podem passar despercebidos.

**O que fica no computador.** O Windows protege a chave salva. O Orbit guarda preferências e histórico de gastos, sem gravar mídia ou o texto das conversas. A OpenAI recebe as fontes selecionadas e as instruções, conforme suas [políticas de dados](https://developers.openai.com/api/docs/guides/your-data).

## Quanto custa a API

| Modo | Por minuto | 10 minutos |
| --- | ---: | ---: |
| Voz | US$ 0,05 | US$ 0,50 |
| Voz com vídeo | US$ 0,07 | US$ 0,70 |
| Em espera | US$ 0,02 | US$ 0,20 |

No modo econômico, a sessão pode entrar em espera durante o silêncio. Basta falar para retomar. **Silenciar ou pausar localmente ainda pode gerar cobrança.** O raciocínio delegado tem custo adicional. A estimativa local pode demorar a refletir o consumo real. Consulte os [preços da OpenAI](https://developers.openai.com/api/docs/pricing#live-session-duration) e o [guia de custos](docs/guide.pt-BR.md#custos-e-limites).

## Saiba mais

[Guia de uso e solução de problemas](docs/guide.pt-BR.md) · [Compilar o aplicativo](docs/guide.pt-BR.md#desenvolvimento) · [Resultados dos testes](docs/verification.pt-BR.md) · [Relatar um problema](https://github.com/carbiecarbie/orbit-live/issues)

[Licença MIT](LICENSE) · [Licença do exemplo da OpenAI](app/OPENAI-LICENSE.txt) · [Ícones Lucide](app/LUCIDE-LICENSE.txt) · [Fonte National Park](app/NATIONAL-PARK-LICENSE.txt)
