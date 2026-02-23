import TopBar from '../components/layout/TopBar.jsx';

export default function Agenda() {
  return (
    <>
      <TopBar title="Agenda" sub="Sábado, 15 de março" />
      <div className="flex-1 flex-center" style={{ padding: 24 }}>
        <p className="color-ink-muted text-base">Atividades em breve (Etapa 4)</p>
      </div>
    </>
  );
}
