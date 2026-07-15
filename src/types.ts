export interface Sentence {
  id: string;
  english: string;
  vietnamese: string;
  difficulty: 'easy' | 'medium' | 'hard';
  hint?: string;
}

export interface PlayerScore {
  id: string;
  name: string;
  time: number; // in seconds, formatted as mm:ss.ms
  accuracy: number; // percentage
  sentenceId: string;
  sentenceText: string;
  difficulty: 'easy' | 'medium' | 'hard';
  date: string;
}

export interface FlyingWord {
  id: string;
  text: string;
  correctIndex: number; // correct position in the original sentence
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  angle: number;
  vAngle: number; // rotational speed
  color: string;
  isClicked: boolean;
  scale: number;
}

export interface SparkParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}
