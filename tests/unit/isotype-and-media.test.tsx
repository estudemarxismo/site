import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IsotypeDiagram } from '../../src/components/islands/IsotypeDiagram';
import { VideoCard } from '../../src/components/islands/VideoCard';
import { isValidYoutubeId } from '../../src/components/islands/MediaLightbox';

describe('IsotypeDiagram', () => {
  it('navega passo a passo no diagrama D — M — D’ com SVG acessível', async () => {
    const user = userEvent.setup();
    const { container } = render(<IsotypeDiagram diagram="dmd" />);
    const caption = () => container.querySelector('figcaption');

    expect(screen.getAllByRole('img', { name: /Fórmula Geral do Capital/i }).length).toBeGreaterThanOrEqual(1);
    const prev = screen.getByRole('button', { name: 'Passo anterior do diagrama' });
    const next = screen.getByRole('button', { name: 'Próximo passo do diagrama' });
    expect(prev).toBeDisabled();
    expect(caption()).toHaveTextContent(/1\. Adiantamento de Dinheiro/i);

    await user.click(next);
    expect(caption()).toHaveTextContent(/2\. Compra de Mercadorias/i);
    expect(prev).not.toBeDisabled();

    await user.click(next);
    await user.click(next);
    expect(caption()).toHaveTextContent(/4\. Realização de Dinheiro Acrescido/i);
    expect(next).toBeDisabled();

    await user.click(prev);
    expect(caption()).toHaveTextContent(/3\. Produção de Valor Novo/i);

    // Clicar diretamente no nó D' (passo 4) do SVG seleciona o passo diretamente
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    await user.click(screen.getAllByText(/MAIS-VALIA \(ΔD\)/i)[0]);
    expect(caption()).toHaveTextContent(/4\. Realização de Dinheiro Acrescido/i);
  });

  it('renderiza diagrama da Jornada de Trabalho, permite clique direto nos blocos/legendas, Auto e tela cheia', async () => {
    const user = userEvent.setup();
    const { container } = render(<IsotypeDiagram diagram="jornada" />);
    const caption = () => container.querySelector('figcaption');

    expect(screen.getAllByRole('img', { name: /Jornada de Trabalho/i }).length).toBeGreaterThanOrEqual(1);

    // Clique direto no bloco 6h (Trabalho Excedente) vai direto ao passo 3
    await user.click(screen.getAllByText('6h')[0]);
    expect(caption()).toHaveTextContent(/3\. Trabalho Excedente/i);

    // Clique direto no bloco 2h (Trabalho Necessário) vai direto ao passo 2
    await user.click(screen.getAllByText('2h')[0]);
    expect(caption()).toHaveTextContent(/2\. Trabalho Necessário/i);

    // Segundo clique em 1h–4h retorna ao passo 1 (Jornada total 8h)
    await user.click(screen.getAllByText('2h')[0]);
    expect(caption()).toHaveTextContent(/1\. A Jornada de Trabalho/i);

    const autoBtn = screen.getByRole('button', { name: /Auto/i });
    expect(autoBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(autoBtn);
    expect(autoBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /Expandir diagrama/i }));
    expect(screen.getByRole('dialog', { name: /Diagrama em tela cheia/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('VideoCard & MediaLightbox (privacy-first click-to-load)', () => {
  it('valida IDs do YouTube contra valores malformados', () => {
    expect(isValidYoutubeId('dQw4w9WgXcQ')).toBe(true);
    expect(isValidYoutubeId('abc')).toBe(false);
    expect(isValidYoutubeId('https://evil.com')).toBe(false);
  });

  it('não renderiza nenhum <iframe> antes do clique e carrega youtube-nocookie.com somente após clique explícito', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <VideoCard
        youtubeId="dQw4w9WgXcQ"
        title="Aula introdutória"
        speaker="Curadoria"
        duration="15 min"
        summary="Resumo da aula"
      />,
    );

    // Zero iframe e sem texto de aviso youtube-nocookie no card inicial
    expect(container.querySelector('iframe')).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
    expect(container.textContent).not.toContain('youtube-nocookie.com');

    await user.click(screen.getByRole('button', { name: /Carregar vídeo/i }));

    const dialog = screen.getByRole('dialog', { name: /Aula introdutória/i });
    expect(dialog).toBeInTheDocument();
    const iframe = dialog.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1',
    );

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
  });
});
