import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import {SpeakerConsole} from './components/SpeakerConsole';
import './styles/app.css';
import './styles/renderer.css';

createRoot(document.getElementById('root')!).render(<StrictMode>{location.hash==='#speaker-console'?<SpeakerConsole/>:<App/>}</StrictMode>);

