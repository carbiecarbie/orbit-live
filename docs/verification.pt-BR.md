# Testes do Orbit Live

[Início](../README.pt-BR.md) · [Relatório técnico em inglês](verification.md)

## Modo Celular · 1.1.0

Em 21/12/2026, o Orbit no Windows se conectou a outro navegador, o Edge com dimensões de celular, em endereço IPv4 privado. O teste leu o QR Code exibido, verificou os dígitos, recusou uma conexão e recuperou uma resposta perdida. A captura só começou após a escolha da fonte. O navegador exibiu duas cores sucessivas de uma janela gerada no Windows e não recebeu faixa de áudio. Também foram verificados rotação, arrasto, modo compacto, desconexão, preferências, separação da API e fechamento da porta local. Não houve consumo de API. A regressão da API usou um serviço simulado.

**Teste manual no Android.** Em 21/12/2026, o usuário confirmou que o modo Celular integrado ao Orbit Live 1.1.0 funcionou no aparelho Android usado no teste. A compatibilidade com iPhone e os avisos do firewall do Windows em outros computadores ainda não foram verificados.

## Testes anteriores da API

Os testes de dezembro de 2026 usaram Windows 11, Ryzen 7 5800X3D e RTX 5080. As imagens foram geradas para os testes e a fala foi sintetizada pelo Windows.

## Duas chamadas reais à API

Na primeira, houve transcrição nos dois sentidos e três tarefas delegadas, mas nenhum byte de vídeo foi enviado. O programa aguardava um evento de retomada que não chegou. A correção permitiu iniciar o envio quando a sessão estivesse pronta e suspender o vídeo ao receber a confirmação de espera.

Na segunda chamada, a voz pediu o número da tela e a cor e a forma da figura no canto, sem dizer as respostas. O GPT-Live identificou **87 e um círculo vermelho**, depois **34 e um quadrado verde**. A composição usou 1280 × 720, câmera com 38% da largura e alvo de 10 quadros por segundo. Houve áudio de retorno com amplitude mensurável. O envio de vídeo parou durante a espera.

A API informou 36 segundos ativos e um em espera na primeira chamada, e 30 ativos e um em espera na segunda. A estimativa conjunta foi de US$ 0,06608. O tempo de vídeo é inferido. Não houve conciliação com a fatura. Os testes usaram a voz Marin, em inglês, e o modelo Luna.

## Verificações locais

A suíte cobre cálculo de custos, limites, eventos repetidos, falhas de conexão e encerramento. Testes com dispositivos simulados verificaram troca de fontes, espelhamento, pausa, retorno, liberação dos dispositivos e encerramento por orçamento. A captura de uma janela de teste do Windows também foi verificada. A conexão local manteve áudio após 60 alternâncias de composição.

A descoberta de microfones foi conferida sem abrir entradas físicas. O teste de idioma alterna entre inglês e português, reinicia o aplicativo, visita as nove abas e compara as preferências antes e depois.

## Desempenho

O teste local inclui transmissor e receptor. Cada etapa durou 6,5 segundos. A memória é a soma dos conjuntos de trabalho dos processos, que pode incluir páginas compartilhadas mais de uma vez.

| Cenário | CPU padrão | Memória padrão | CPU sem aceleração | Memória sem aceleração |
| --- | ---: | ---: | ---: | ---: |
| Sem chamada | 0,57% | 314 MiB | 0,05% | 284 MiB |
| Voz | 0,26% | 414 MiB | 0,29% | 367 MiB |
| Tela | 0,75% | 465 MiB | 0,89% | 417 MiB |
| Tela e câmera | 1,25% | 529 MiB | 1,49% | 729 MiB |
| Câmera espelhada | 1,21% | 538 MiB | 1,59% | 931 MiB |
| Prévia oculta | 1,17% | 547 MiB | 1,37% | 944 MiB |
| Vídeo suspenso | 0,63% | 547 MiB | 0,62% | 946 MiB |
| Retomada | 1,17% | 559 MiB | 1,45% | 942 MiB |
| Câmera | 0,64% | 567 MiB | 0,70% | 915 MiB |

O teste de composição entregou 65 quadros com aceleração padrão e 66 por software. A configuração padrão foi mantida pelo menor uso de CPU e memória nessa etapa. O teste não identificou o codificador físico nem mediu o impacto em jogos.

## Limites da verificação

Faltam medições em jogos reais, sessões de várias horas, diferentes dispositivos físicos e ambientes com eco. O teste visual não comprova interpretação de expressões faciais. A recuperação de rede foi testada com eventos controlados. Os pacotes não têm assinatura digital. Para detalhes sobre as dependências de compilação, consulte o [relatório técnico](verification.md).
