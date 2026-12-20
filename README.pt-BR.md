<div align="center">

<img src="docs/images/orbit.png" width="84" alt="">

# Orbit Live

**Converse com o GPT-Live enquanto joga, programa ou estuda no Windows 11.**

[English](README.md) · **Português (Brasil)**

[**Baixar o instalador**](https://github.com/carbiecarbie/orbit-live/releases/latest/download/Orbit-Live-Setup.exe) &nbsp; · &nbsp; [Versão portátil](https://github.com/carbiecarbie/orbit-live/releases/latest/download/Orbit-Live-Portable-x64.zip) &nbsp; · &nbsp; [Notas da versão](https://github.com/carbiecarbie/orbit-live/releases/latest)

<img src="docs/images/conversation-pt.png" width="860" alt="Conversa por voz sobre como tocar de ouvido, com transcrição e estimativa de custo">

<sub>Conversa de exemplo no perfil Aprendizado.</sub>

</div>

Compartilhe só a janela em que surgiu a dúvida e pergunte em voz alta. Se a resposta seguir por outro caminho, interrompa e explique o que quis dizer. Dá para ligar a webcam, trocar a janela compartilhada ou voltar só para a voz sem encerrar a conversa.

O Orbit Live é um aplicativo independente para Windows, desenvolvido a partir do [exemplo de GPT-Live da OpenAI](https://github.com/openai/openai-agents-js/tree/main/examples/live). Você usa sua própria chave da API da OpenAI. **O consumo da API é cobrado à parte da assinatura do ChatGPT.**

## Primeira conversa

1. Execute o instalador ou extraia todo o ZIP portátil e abra **Orbit Live.exe**. As duas versões exigem Windows 11 de 64 bits e ainda não têm assinatura digital.
2. Para usar o aplicativo em português, abra **Settings → General → Interface language**, escolha **Português (Brasil)** e clique em **Save changes**.
3. Clique em **Adicionar chave da API** e informe uma [chave de projeto](https://platform.openai.com/api-keys) com cobrança ativa e acesso ao GPT-Live na janela do Windows.
4. Em **Configurações → Orçamento**, experimente um limite de US$ 1 por sessão e mantenha o encerramento automático ligado. Zero significa sem limite.
5. Escolha um perfil, clique em **Iniciar sessão**, autorize o microfone e fale. A câmera e o compartilhamento de tela começam desligados.

A voz inicial é Bossa. A conversa já começa em português brasileiro, mesmo com a interface em inglês. Você pode mudar isso em **Assistente → Idioma da conversa**.

## Quando você precisa da tela inteira

<img align="right" src="docs/images/compact-pt.png" width="340" alt="Janela compacta com controles de voz, câmera e tela">

Clique nas setas diagonais para deixar os controles à vista sobre o jogo ou editor. Se preferir, configure atalhos globais e minimize o Orbit para a bandeja do Windows.

**Fechar a janela mantém a chamada ativa.** Para parar a captura, use **Encerrar sessão**. Para sair do aplicativo, clique com o botão direito no ícone da bandeja e escolha **Sair do Orbit Live**.

<br clear="both">

## Do seu jeito

| [Perfis do assistente](docs/images/profiles-pt.png) | [Controle de gastos](docs/images/budget-pt.png) |
| --- | --- |
| ![Voz, iniciativa e tempo de resposta](docs/images/profiles-pt.png) | ![Limites por sessão e por dia](docs/images/budget-pt.png) |
| Comece com Jogos, Programação, Aprendizado ou Casual. Escolha a voz, o momento de responder e o modelo que resolve as perguntas mais difíceis. | Acompanhe os custos estimados, configure avisos e consulte sessões anteriores sem guardar transcrições. |

**Tela e câmera juntas.** O Orbit coloca a câmera em um canto da tela e transmite uma única faixa de vídeo. Você pode mover, redimensionar ou espelhar a câmera. A prévia mostra a composição enviada. Textos pequenos e gestos rápidos podem passar despercebidos.

**O que fica no computador.** O Windows protege a chave salva. O Orbit guarda preferências e histórico de gastos, sem gravar mídia ou o texto das conversas. A OpenAI recebe as fontes selecionadas e as instruções, conforme suas [políticas de dados](https://developers.openai.com/api/docs/guides/your-data).

## Quanto custa

| Modo | Por minuto | 10 minutos |
| --- | ---: | ---: |
| Voz | US$ 0,05 | US$ 0,50 |
| Voz com vídeo | US$ 0,07 | US$ 0,70 |
| Em espera | US$ 0,02 | US$ 0,20 |

No modo econômico, a sessão pode entrar em espera durante o silêncio. Basta falar para retomar. **Silenciar ou pausar localmente ainda pode gerar cobrança.** O raciocínio delegado tem custo adicional. A estimativa local pode demorar a refletir o consumo real. Consulte os [preços da OpenAI](https://developers.openai.com/api/docs/pricing#live-session-duration) e o [guia de custos](docs/guide.pt-BR.md#custos-e-limites).

## Saiba mais

[Guia de uso e solução de problemas](docs/guide.pt-BR.md) · [Compilar o aplicativo](docs/guide.pt-BR.md#desenvolvimento) · [Resultados dos testes](docs/verification.pt-BR.md) · [Relatar um problema](https://github.com/carbiecarbie/orbit-live/issues)

[Licença MIT](LICENSE) · [Licença do exemplo da OpenAI](app/OPENAI-LICENSE.txt) · [Ícones Lucide](app/LUCIDE-LICENSE.txt)
