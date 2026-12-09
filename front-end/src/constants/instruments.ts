import type {
  EffectDefinition,
  EffectId,
  InstrumentDefinition,
  InstrumentId,
} from '@/types/instrument';

export const EFFECT_ORDER: EffectId[] = [
  'lowcut',
  'compressor',
  'deesser',
  'distortion',
  'equalizer',
  'chorus',
  'delay',
  'reverb',
];

export const EFFECTS: Record<EffectId, EffectDefinition> = {
  lowcut: {
    id: 'lowcut',
    label: 'Corte de graves',
    description:
      'Remove o ronco grave de fundo e os estouros de "p" e "b" no microfone.',
    defaultAmount: 40,
  },
  deesser: {
    id: 'deesser',
    label: 'De-esser',
    description:
      'Suaviza o chiado dos "s" e "ch" sem escurecer o resto da voz.',
    defaultAmount: 40,
  },
  compressor: {
    id: 'compressor',
    label: 'Compressor',
    description:
      'Nivela o volume: reduz os picos e deixa o som mais constante.',
    defaultAmount: 40,
  },
  distortion: {
    id: 'distortion',
    label: 'Distorção',
    description: 'Satura o som, do crunch leve ao timbre pesado.',
    defaultAmount: 40,
  },
  equalizer: {
    id: 'equalizer',
    label: 'Equalizador',
    description: 'Realça a presença e o brilho para o som se destacar na mix.',
    defaultAmount: 40,
  },
  chorus: {
    id: 'chorus',
    label: 'Chorus',
    description: 'Dobra o som com uma leve variação, deixando-o mais largo.',
    defaultAmount: 40,
  },
  delay: {
    id: 'delay',
    label: 'Delay',
    description: 'Repete o som como um eco que vai sumindo.',
    defaultAmount: 30,
  },
  reverb: {
    id: 'reverb',
    label: 'Reverb',
    description: 'Simula o som de uma sala, dando espaço e profundidade.',
    defaultAmount: 30,
  },
};

export const INSTRUMENTS: Record<InstrumentId, InstrumentDefinition> = {
  'electric-guitar': {
    id: 'electric-guitar',
    label: 'Guitarra elétrica',
    tip: 'Se tiver interface de áudio, ligue a guitarra direto nela. Com amplificador, deixe o microfone a cerca de 10 cm do alto-falante. Grave o som limpo e use os efeitos aqui: assim você muda o timbre depois sem regravar.',
    effects: [
      'compressor',
      'distortion',
      'equalizer',
      'chorus',
      'delay',
      'reverb',
    ],
    recommended: ['compressor', 'distortion', 'reverb'],
  },
  'acoustic-guitar': {
    id: 'acoustic-guitar',
    label: 'Violão',
    tip: 'Aponte o microfone para a região onde o braço encontra o corpo, a uns 15 a 20 cm. Evite apontar direto para a boca do violão, porque o som fica embolado e com graves demais.',
    effects: ['compressor', 'equalizer', 'chorus', 'reverb'],
    recommended: ['compressor', 'equalizer', 'reverb'],
  },
  keyboard: {
    id: 'keyboard',
    label: 'Teclado',
    tip: 'Se o teclado tem saída de linha, ligue na interface de áudio em vez de usar o microfone: o som sai limpo e sem ruído da sala. Cuidado com o volume de saída para não estourar a entrada.',
    effects: ['equalizer', 'chorus', 'delay', 'reverb'],
    recommended: ['equalizer', 'reverb'],
  },
  drums: {
    id: 'drums',
    label: 'Bateria',
    tip: 'Com um só microfone, posicione-o a cerca de 1 m de altura, à frente da bateria, apontando entre a caixa e o bumbo. A bateria tem picos altos, então confira se o medidor não chega no máximo.',
    effects: ['compressor', 'equalizer', 'reverb'],
    recommended: ['compressor', 'equalizer'],
  },
  voice: {
    id: 'voice',
    label: 'Voz',
    tip: 'Fique a uns 15 a 20 cm do microfone, de preferência com um filtro anti-pop (ou uma meia fina esticada) na frente. Grave num cômodo com tecidos, como sofá e cortinas, longe de paredes lisas, para reduzir o eco. Confira se o medidor não chega no máximo nas notas fortes.',
    effects: [
      'lowcut',
      'compressor',
      'deesser',
      'equalizer',
      'delay',
      'reverb',
    ],
    recommended: ['lowcut', 'compressor', 'deesser', 'reverb'],
  },
};

export const INSTRUMENT_LIST: InstrumentDefinition[] =
  Object.values(INSTRUMENTS);
