import { Buffer } from 'buffer';
(globalThis as any).Buffer = Buffer;

import { render } from 'preact';
import { App } from './components/App';
import './styles/global.css';

render(<App />, document.getElementById('app')!);
