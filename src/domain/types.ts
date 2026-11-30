export const CANVAS_WIDTH = 1600;
export const CANVAS_HEIGHT = 900;

export type ElementKind =
  | 'text'
  | 'image'
  | 'shape'
  | 'timeline'
  | 'comparison'
  | 'pyramid'
  | 'stats'
  | 'quote'
  | 'quiz';

export interface Theme {
  id: string;
  name: string;
  description: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  headingFont: string;
  bodyFont: string;
  radius: number;
}

export interface ElementBase {
  id: string;
  kind: ElementKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
}

export interface TextElement extends ElementBase {
  kind: 'text';
  text: string;
  color: string;
  fontSize: number;
  fontWeight: number;
  fontFamily: string;
  align: 'right' | 'center' | 'left';
  lineHeight: number;
  letterSpacing: number;
  background: string;
  padding: number;
  borderRadius: number;
}

export interface ImageElement extends ElementBase {
  kind: 'image';
  src: string;
  alt: string;
  fit: 'cover' | 'contain' | 'fill';
  borderRadius: number;
  borderColor: string;
  borderWidth: number;
  shadow: number;
  filter: 'none' | 'grayscale' | 'sepia' | 'contrast';
}

export type ShapeType = 'rectangle' | 'circle' | 'triangle' | 'diamond' | 'line' | 'arrow' | 'star';

export interface ShapeElement extends ElementBase {
  kind: 'shape';
  shape: ShapeType;
  fill: string;
  stroke: string;
  strokeWidth: number;
  borderRadius: number;
}

export interface TimelineItem {
  id: string;
  title: string;
  detail: string;
  color: string;
}

export interface TimelineElement extends ElementBase {
  kind: 'timeline';
  title: string;
  orientation: 'horizontal' | 'vertical';
  items: TimelineItem[];
  color: string;
  textColor: string;
}

export interface ComparisonColumn {
  title: string;
  subtitle: string;
  color: string;
  items: string[];
}

export interface ComparisonElement extends ElementBase {
  kind: 'comparison';
  title: string;
  columns: ComparisonColumn[];
  textColor: string;
}

export interface PyramidLevel {
  id: string;
  label: string;
  detail: string;
  color: string;
}

export interface PyramidElement extends ElementBase {
  kind: 'pyramid';
  title: string;
  levels: PyramidLevel[];
  textColor: string;
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
  color: string;
}

export interface StatsElement extends ElementBase {
  kind: 'stats';
  title: string;
  items: StatItem[];
  textColor: string;
}

export interface QuoteElement extends ElementBase {
  kind: 'quote';
  quote: string;
  attribution: string;
  color: string;
  accent: string;
  fontSize: number;
}

export interface QuizOption {id:string;text:string;}
export interface QuizElement extends ElementBase {
  kind:'quiz';
  question:string;
  options:QuizOption[];
  correctIndex:number;
  explanation:string;
  accent:string;
  textColor:string;
}

export type SlideElement =
  | TextElement
  | ImageElement
  | ShapeElement
  | TimelineElement
  | ComparisonElement
  | PyramidElement
  | StatsElement
  | QuoteElement
  | QuizElement;

export interface Slide {
  id: string;
  name: string;
  background: string;
  backgroundImage: string;
  elements: SlideElement[];
  notes: string;
  transition: 'fade' | 'slide' | 'zoom' | 'none';
}

export interface CustomTemplate {
  id: string;
  name: string;
  slide: Slide;
  createdAt: number;
}

export interface Project {
  version: 2;
  id: string;
  title: string;
  themeId: string;
  customTheme?: Theme;
  createdAt: number;
  updatedAt: number;
  slides: Slide[];
  customTemplates: CustomTemplate[];
}

export interface StoredProjectSummary {
  id: string;
  title: string;
  updatedAt: number;
  slideCount: number;
  themeId: string;
}

export type HistoryState = {
  past: Project[];
  present: Project;
  future: Project[];
};

