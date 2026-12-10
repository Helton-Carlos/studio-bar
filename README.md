# 🎸 Studio Bar — Gravação & Produção Musical

> **Onde a energia do palco encontra a precisão do estúdio.**

O **Studio Bar** é um projeto dedicado à gravação ao vivo, captação de áudio multipista e produção audiovisual de bandas independentes. Unimos a atmosfera autêntica e descontraída de um bar cultural com infraestrutura acústica e equipamentos profissionais para registrar sessões musicais com máxima fidelidade e identidade.

---

## 🎯 Sobre o Projeto

Muitas bandas perdem sua principal essência — a química do ao vivo — dentro de estúdios tradicionais frios e engessados. O **Studio Bar** nasce para resolver isso:

- **Sessões Live (Ao Vivo no Estúdio):** Captação simultânea de áudio e vídeo em ambiente intimista.
- **Produção para Bandas Independentes:** Gravação de EPs, singles, ensaios abertos e _live sessions_ prontas para plataformas de streaming e YouTube.
- **Cultura & Cena Local:** Fortalecimento do cenário autoral, conectando músicos, produtores e público.

---

## 🎛️ O que Oferecemos

- 🎙️ **Captação Multipista:** Gravação individualizada de cada instrumento e voz para mixagem precisa.
- 🎚️ **Mixagem e Masterização:** Tratamento sonoro adaptado à identidade de cada gênero (Rock, Punk, Hardcore, Indie, Metal, MPB e afins).
- 🎥 **Captação Audiovisual:** Registro multicâmera em alta definição para _live sessions_ e materiais promocionais.
- 🍻 **Ambiente Criativo:** Espaço pensado para deixar os músicos à vontade, extraindo performances reais e espontâneas.

---

## 💻 Sobre este Repositório _(Opcional — ajuste conforme o objetivo do código)_

Este repositório contém o código-fonte da plataforma web do **Studio Bar**, desenvolvida para apresentar o portfólio de sessões gravadas, equipamentos disponíveis e facilitar o agendamento de horários para bandas.

### Funcionalidades Principais

- Catálogo de _Live Sessions_ e lançamentos gravados no estúdio.
- Lista técnica (_Rider_ e equipamentos disponíveis na casa).
- Formulário / integração para orçamento e reserva de horários de gravação.

### Tecnologias Utilizadas

- **Frontend:** `Vue.js / Typescript / Tailwind CSS`
- **Backend / API:** `Python / FastAPI`

---

## ▶️ Como rodar

Pré-requisitos: **Node.js** (com npm) e **Python 3.11 ou superior**.

Abra dois terminais na raiz do projeto, um para o back-end e outro para o front-end.

### Back-end (porta 8000)

```powershell
cd back-end
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --reload --port 8000
```

No Linux ou macOS, troque `py -3` por `python3` e `.\.venv\Scripts\python.exe` por `.venv/bin/python`.

- API: http://localhost:8000/api
- Documentação interativa: http://localhost:8000/docs
- Testes: `.\.venv\Scripts\python.exe -m pytest`

Sem a variável `SECRET_KEY`, o back-end gera uma chave temporária a cada início, e os logins feitos antes de reiniciar deixam de valer. Para fixá-la, copie `back-end/.env.example` para `back-end/.env` e preencha.

### Front-end (porta 3000)

```powershell
cd front-end
npm install
npm run dev
```

- App: http://localhost:3000
- Sem o back-end ligado, o app continua funcionando offline, só sem o backup na nuvem.
- Para usar os dados simulados (MSW) em vez do back-end real: `npm run dev:mocks`
- Build de produção: `npm run build`

### Primeiro uso

1. Suba o back-end e o front-end.
2. No Dashboard, clique em **Entrar** e depois em **Criar agora** para cadastrar sua conta.
3. Seus projetos passam a ser salvos na nuvem e aparecem em outros dispositivos ao sincronizar.

---

## 🚀 Veja nossa tela

<img width="1743" height="898" alt="image" src="https://github.com/user-attachments/assets/006df6da-1a8e-4446-bb55-973636802495" />
