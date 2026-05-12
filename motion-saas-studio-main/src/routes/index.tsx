import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, Waves, Fish, Heart, Shield, Sparkles, Users } from "lucide-react";
import otterMascot from "@/assets/otter-mascot.png";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{ background: "var(--gradient-radial)" }}
      />

      {/* Nav */}
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="fixed top-0 inset-x-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border/60"
      >
        <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="text-2xl">🦦</span>
            <span>Lontrava</span>
          </a>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#sobre" className="hover:text-foreground transition-colors">Sobre</a>
            <a href="#servicos" className="hover:text-foreground transition-colors">Serviços</a>
            <a href="#mascote" className="hover:text-foreground transition-colors">Mascote</a>
            <a href="#contato" className="hover:text-foreground transition-colors">Contato</a>
          </div>
          <button
            className="px-4 py-2 rounded-full text-sm font-semibold text-primary-foreground hover:scale-105 transition-transform"
            style={{ background: "var(--gradient-hero)" }}
          >
            Começar
          </button>
        </nav>
      </motion.header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 relative">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border bg-card text-xs font-medium mb-6"
            >
              <Waves className="h-3.5 w-3.5 text-primary" />
              Mergulhe em algo novo
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tighter leading-[1.05] mb-6"
            >
              Soluções que{" "}
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "var(--gradient-hero)" }}
              >
                fluem
              </span>{" "}
              com você.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25 }}
              className="text-lg text-muted-foreground mb-8 max-w-lg"
            >
              Na Lontrava, transformamos ideias em experiências digitais ágeis, brincalhonas
              e poderosas — com a curiosidade de uma lontra e a precisão de quem entende do ofício.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
              className="flex items-center gap-3 flex-wrap"
            >
              <button
                className="group inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-primary-foreground hover:scale-[1.03] transition-transform"
                style={{ background: "var(--gradient-hero)", boxShadow: "var(--shadow-glow)" }}
              >
                Conhecer a Lontrava
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button className="px-6 py-3 rounded-full font-semibold border border-border bg-card hover:bg-secondary transition-colors">
                Ver projetos
              </button>
            </motion.div>
          </div>

          {/* Mascot */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3, type: "spring" }}
            className="relative flex justify-center"
          >
            {/* Floating bubbles */}
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-primary/20 border border-primary/30"
                style={{
                  width: 16 + i * 6,
                  height: 16 + i * 6,
                  left: `${15 + i * 13}%`,
                  top: `${20 + (i % 3) * 25}%`,
                }}
                animate={{
                  y: [0, -20, 0],
                  opacity: [0.4, 0.8, 0.4],
                }}
                transition={{
                  duration: 3 + i * 0.4,
                  repeat: Infinity,
                  delay: i * 0.3,
                  ease: "easeInOut",
                }}
              />
            ))}
            <motion.img
              src={otterMascot}
              alt="Otto, a lontra mascote da Lontrava"
              width={1024}
              height={1024}
              className="relative w-full max-w-md drop-shadow-2xl"
              animate={{ y: [0, -12, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />
          </motion.div>
        </div>
      </section>

      {/* Sobre / stats */}
      <section id="sobre" className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-4 gap-6">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="p-6 rounded-2xl bg-card border border-border text-center"
                style={{ boxShadow: "var(--shadow-soft)" }}
              >
                <div
                  className="text-4xl font-bold mb-2 bg-clip-text text-transparent"
                  style={{ backgroundImage: "var(--gradient-hero)" }}
                >
                  {s.value}
                </div>
                <div className="text-sm text-muted-foreground">{s.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Serviços */}
      <section id="servicos" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4">
              O que a Lontrava faz melhor
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              Nadamos contra a correnteza para entregar resultados que outros não conseguem.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                whileHover={{ y: -6 }}
                className="group p-7 rounded-3xl border border-border bg-card hover:border-primary/40 transition-colors"
                style={{ boxShadow: "var(--shadow-soft)" }}
              >
                <div
                  className="h-12 w-12 rounded-2xl flex items-center justify-center mb-5 transition-transform group-hover:scale-110 group-hover:rotate-6"
                  style={{ background: i % 2 === 0 ? "var(--gradient-hero)" : "var(--gradient-warm)" }}
                >
                  <s.icon className="h-6 w-6 text-primary-foreground" />
                </div>
                <h3 className="text-xl font-bold mb-2 tracking-tight">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Mascote */}
      <section id="mascote" className="py-24 px-6">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <div
              className="absolute inset-0 rounded-full blur-3xl opacity-30"
              style={{ background: "var(--gradient-hero)" }}
            />
            <motion.img
              src={otterMascot}
              alt="Otto, a lontra mascote"
              loading="lazy"
              width={1024}
              height={1024}
              className="relative w-full max-w-sm mx-auto"
              animate={{ rotate: [-3, 3, -3] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div className="text-sm uppercase tracking-widest text-primary font-semibold mb-3">
              Conheça o Otto
            </div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-6">
              Curioso, ágil e sempre brincalhão.
            </h2>
            <p className="text-muted-foreground text-lg mb-6 leading-relaxed">
              Otto é a alma da Lontrava. Como toda boa lontra, ele adora resolver problemas
              em equipe, brincar com novas ideias e mergulhar fundo em desafios complexos —
              sempre com um sorriso no rosto.
            </p>
            <ul className="space-y-3">
              {["🦦 Trabalha em equipe", "💡 Sempre curioso", "⚡ Rápido e ágil", "❤️ Apaixonado pelo que faz"].map(
                (t) => (
                  <li key={t} className="flex items-center gap-3 text-sm font-medium">
                    {t}
                  </li>
                ),
              )}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section id="contato" className="py-24 px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="max-w-4xl mx-auto text-center p-12 md:p-20 rounded-[2.5rem] relative overflow-hidden"
          style={{ background: "var(--gradient-hero)", boxShadow: "var(--shadow-glow)" }}
        >
          <div className="absolute inset-0 opacity-10">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-white"
                style={{
                  width: Math.random() * 40 + 10,
                  height: Math.random() * 40 + 10,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{ y: [0, -30, 0], opacity: [0.3, 0.8, 0.3] }}
                transition={{ duration: 3 + Math.random() * 3, repeat: Infinity, delay: Math.random() * 2 }}
              />
            ))}
          </div>
          <div className="relative">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4 text-primary-foreground">
              Vamos nadar juntos?
            </h2>
            <p className="text-primary-foreground/90 text-lg mb-8 max-w-xl mx-auto">
              Conte para o Otto sobre seu projeto. Resposta em até 24 horas.
            </p>
            <button className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full font-semibold bg-background text-foreground hover:scale-[1.03] transition-transform">
              Falar com a Lontrava
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </section>

      <footer className="py-10 px-6 border-t border-border text-center text-sm text-muted-foreground">
        © 2026 Lontrava · Feito com 🦦 e muita curiosidade.
      </footer>
    </div>
  );
}

const stats = [
  { value: "120+", label: "Projetos entregues" },
  { value: "98%", label: "Clientes felizes" },
  { value: "24h", label: "Tempo de resposta" },
  { value: "8 anos", label: "De experiência" },
];

const services = [
  { icon: Sparkles, title: "Branding", desc: "Identidades vivas e memoráveis que dão personalidade à sua marca." },
  { icon: Waves, title: "Web Design", desc: "Sites fluidos, rápidos e bonitos — feitos para converter." },
  { icon: Fish, title: "Produto Digital", desc: "Apps e plataformas pensados de ponta a ponta com seu usuário no centro." },
  { icon: Users, title: "Consultoria", desc: "Orientação estratégica para times que querem crescer com clareza." },
  { icon: Shield, title: "Manutenção", desc: "Suporte contínuo para que tudo siga rodando sem soluços." },
  { icon: Heart, title: "Cuidado", desc: "Atendimento próximo, humano e atento aos detalhes que importam." },
];
