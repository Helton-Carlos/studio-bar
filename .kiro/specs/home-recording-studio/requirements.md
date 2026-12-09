# Requirements Document

## Introduction

Este documento especifica os requisitos para um estúdio de gravação web caseiro que permite a uma pessoa gravar, editar e produzir seu próprio CD de forma independente. O sistema será desenvolvido como uma aplicação web usando Vue.js, Vite e Tailwind CSS, fornecendo uma interface intuitiva para gravação multipista, edição básica e mixagem de áudio.

O objetivo é democratizar a produção musical, permitindo que músicos independentes criem gravações de qualidade profissional em casa, sem necessidade de equipamentos caros ou conhecimento técnico avançado.

## Glossary

- **Sistema**: A aplicação web de estúdio de gravação caseiro
- **Usuário**: O músico ou produtor que utiliza o sistema para gravar seu CD
- **Projeto**: Uma coleção de faixas de áudio que representa um álbum ou CD em desenvolvimento
- **Faixa**: Uma gravação de áudio individual (exemplo: vocal, guitarra, bateria)
- **Sessão de Gravação**: O período em que o usuário está ativamente gravando áudio através do microfone
- **Mixer**: Interface para ajustar volume, pan e efeitos de múltiplas faixas
- **Timeline**: Linha do tempo visual que mostra as faixas e permite navegação temporal
- **Exportação**: Processo de gerar um arquivo de áudio final mixado

## Requirements

### Requirement 1: Gerenciamento de Projetos

**User Story**: Como usuário, preciso criar e gerenciar projetos musicais para organizar as diferentes músicas do meu CD.

#### Acceptance Criteria

1.1 WHEN o usuário acessa o sistema pela primeira vez, THE Sistema SHALL exibir um dashboard vazio com opção de criar novo projeto

1.2 WHEN o usuário clica em "Criar Novo Projeto", THE Sistema SHALL solicitar nome do projeto e BPM (batidas por minuto)

1.3 THE Sistema SHALL armazenar projetos no localStorage do navegador

1.4 WHEN o usuário acessa o dashboard, THE Sistema SHALL exibir lista de todos os projetos salvos com nome, data de criação e duração total

1.5 WHEN o usuário clica em um projeto existente, THE Sistema SHALL abrir o projeto com todas as faixas e configurações salvas

1.6 WHEN o usuário está em um projeto, THE Sistema SHALL fornecer opção para renomear ou excluir o projeto

### Requirement 2: Gravação de Áudio

**User Story**: Como usuário, preciso gravar múltiplas faixas de áudio para construir minha música camada por camada.

#### Acceptance Criteria

2.1 WHEN o usuário está em um projeto, THE Sistema SHALL exibir botão para adicionar nova faixa de gravação

2.2 WHEN o usuário adiciona nova faixa, THE Sistema SHALL solicitar permissão de acesso ao microfone do navegador

2.3 WHEN o usuário clica em gravar em uma faixa, THE Sistema SHALL iniciar captura de áudio do microfone

2.4 WHILE gravando, THE Sistema SHALL exibir indicador visual de nível de áudio em tempo real

2.5 WHILE gravando, THE Sistema SHALL exibir timer com tempo decorrido da gravação

2.6 WHEN o usuário clica em parar gravação, THE Sistema SHALL finalizar a captura e adicionar o áudio gravado à faixa na timeline

2.7 THE Sistema SHALL suportar pelo menos 8 faixas simultâneas por projeto

2.8 WHEN uma faixa contém áudio gravado, THE Sistema SHALL exibir forma de onda visual do áudio

### Requirement 3: Reprodução e Navegação

**User Story**: Como usuário, preciso ouvir minhas gravações para avaliar o resultado e fazer ajustes.

#### Acceptance Criteria

3.1 WHEN um projeto contém pelo menos uma faixa com áudio, THE Sistema SHALL exibir controles de reprodução (play, pause, stop)

3.2 WHEN o usuário clica em play, THE Sistema SHALL reproduzir todas as faixas não silenciadas simultaneamente em sincronia

3.3 WHEN o usuário clica em pause, THE Sistema SHALL pausar a reprodução mantendo a posição atual

3.4 WHEN o usuário clica em stop, THE Sistema SHALL parar reprodução e retornar ao início

3.5 THE Sistema SHALL exibir indicador visual da posição atual na timeline durante reprodução

3.6 WHEN o usuário clica em um ponto da timeline, THE Sistema SHALL mover a posição de reprodução para aquele ponto

3.7 WHILE reproduzindo, THE Sistema SHALL atualizar o indicador de posição em tempo real

### Requirement 4: Mixagem Básica

**User Story**: Como usuário, preciso ajustar o volume e balanço de cada faixa para criar uma mixagem equilibrada.

#### Acceptance Criteria

4.1 WHEN uma faixa é criada, THE Sistema SHALL fornecer controle deslizante de volume (0-100%)

4.2 WHEN o usuário ajusta o volume de uma faixa, THE Sistema SHALL aplicar o novo nível imediatamente na reprodução

4.3 WHEN uma faixa é criada, THE Sistema SHALL fornecer controle de pan (esquerda-centro-direita)

4.4 WHEN o usuário ajusta o pan, THE Sistema SHALL aplicar o posicionamento estéreo imediatamente

4.5 WHEN uma faixa é criada, THE Sistema SHALL fornecer botão mute/unmute

4.6 WHEN o usuário ativa mute em uma faixa, THE Sistema SHALL silenciar aquela faixa durante reprodução

4.7 WHEN uma faixa é criada, THE Sistema SHALL fornecer botão solo

4.8 WHEN o usuário ativa solo em uma faixa, THE Sistema SHALL silenciar todas as outras faixas durante reprodução

### Requirement 5: Edição de Faixas

**User Story**: Como usuário, preciso fazer edições básicas nas minhas gravações para corrigir erros e melhorar o resultado.

#### Acceptance Criteria

5.1 WHEN o usuário seleciona uma região de áudio na timeline, THE Sistema SHALL destacar visualmente a região selecionada

5.2 WHEN uma região está selecionada, THE Sistema SHALL fornecer opção de excluir

5.3 WHEN o usuário exclui uma região, THE Sistema SHALL remover aquele trecho de áudio da faixa

5.4 WHEN o usuário clica em uma faixa gravada, THE Sistema SHALL permitir renomear a faixa

5.5 WHEN o usuário arrasta uma faixa verticalmente, THE Sistema SHALL reordenar as faixas na timeline

5.6 WHEN uma faixa contém áudio, THE Sistema SHALL fornecer opção de excluir a faixa completamente

### Requirement 6: Exportação Final

**User Story**: Como usuário, preciso exportar minha mixagem final como arquivo de áudio para distribuir meu CD.

#### Acceptance Criteria

6.1 WHEN um projeto contém pelo menos uma faixa com áudio, THE Sistema SHALL fornecer botão "Exportar Mixagem"

6.2 WHEN o usuário clica em exportar, THE Sistema SHALL processar todas as faixas não silenciadas em um único arquivo

6.3 WHEN a exportação é concluída, THE Sistema SHALL gerar arquivo de áudio no formato WAV

6.4 WHEN o arquivo é gerado, THE Sistema SHALL iniciar download automático do arquivo

6.5 WHILE processando exportação, THE Sistema SHALL exibir indicador de progresso

6.6 IF a exportação falhar, THEN THE Sistema SHALL exibir mensagem de erro explicativa

### Requirement 7: Interface e Usabilidade

**User Story**: Como usuário, preciso de uma interface intuitiva e responsiva para trabalhar confortavelmente no meu estúdio caseiro.

#### Acceptance Criteria

7.1 THE Sistema SHALL usar Tailwind CSS para estilização consistente

7.2 THE Sistema SHALL exibir todas as faixas em uma timeline visual scrollável

7.3 THE Sistema SHALL usar esquema de cores escuro (dark theme) para reduzir fadiga visual

7.4 WHEN o usuário realiza uma ação, THE Sistema SHALL fornecer feedback visual imediato

7.5 THE Sistema SHALL ser responsivo para telas de desktop (mínimo 1024px de largura)

7.6 WHEN ocorre um erro, THE Sistema SHALL exibir mensagem de erro clara e acionável

7.7 THE Sistema SHALL incluir tooltips explicativos nos principais controles

### Requirement 8: Metrônomo

**User Story**: Como usuário, preciso de um metrônomo para manter o tempo durante as gravações.

#### Acceptance Criteria

8.1 WHEN um projeto é criado com BPM definido, THE Sistema SHALL fornecer botão para ativar/desativar metrônomo

8.2 WHEN o metrônomo está ativado e usuário inicia reprodução ou gravação, THE Sistema SHALL reproduzir click de metrônomo no BPM configurado

8.3 WHEN o metrônomo está ativado, THE Sistema SHALL fornecer controle de volume do metrônomo independente

8.4 WHEN o usuário altera o BPM do projeto, THE Sistema SHALL ajustar o metrônomo imediatamente

8.5 THE Sistema SHALL sincronizar o metrônomo com a timeline do projeto
