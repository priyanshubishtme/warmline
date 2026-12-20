import { ExternalLink, Github } from 'lucide-react';
import { FooterScene, WeatherMark } from './Ornaments.jsx';

export default function SiteFooter({ live }) {
  return (
    <footer className="relative mt-10">
      <FooterScene className="relative -mb-6" />
      <div className="mx-auto grid max-w-[1200px] gap-8 px-5 py-10 sm:grid-cols-3 lg:px-8">
        <div>
          <p className="font-display text-[19px]">Warmline</p>
          <p className="mt-2 max-w-[34ch] text-[12.5px] leading-relaxed text-muted">
            A campus winter essentials board. Built with React, AWS Lambda and DynamoDB.
          </p>
        </div>

        <div>
          <p className="eyebrow">Docs</p>
          <ul className="mt-3 space-y-2 text-[12.5px] text-ink-2">
            <li>
              <a href="/docs/README.md" type="text/markdown" className="inline-flex items-center gap-1 hover:text-ember">
                README <ExternalLink size={10} />
              </a>
            </li>
            <li>
              <a href="/docs/ARCHITECTURE.md" className="inline-flex items-center gap-1 hover:text-ember">
                System architecture <ExternalLink size={10} />
              </a>
            </li>
            <li>
              <a href="/docs/DEPLOY-AWS.md" className="inline-flex items-center gap-1 hover:text-ember">
                AWS deploy guide <ExternalLink size={10} />
              </a>
            </li>
            <li>
              <a href="/docs/CREDITS.md" className="inline-flex items-center gap-1 hover:text-ember">
                Credits <ExternalLink size={10} />
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow">Live data</p>
          <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-ink-2">
            <WeatherMark kind="snow" className="h-[14px] w-[14px] text-ember" />
            {live?.now ? `${Math.round(live.now.tempC)}°C in ${live.campus.label}` : 'Conditions offline'}
          </p>
          <a
            href={live?.sourceUrl || 'https://open-meteo.com/'}
            target="_blank"
            rel="noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] text-muted hover:text-ink"
          >
            Weather by Open-Meteo <ExternalLink size={9} />
          </a>
          <p className="mt-4 flex items-center gap-1.5 text-[11.5px] text-muted">
            <Github size={12} /> <a href="https://github.com/priyanshubishtme/warmline">View on GitHub</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
