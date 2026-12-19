"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { EnvelopeIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import { authClient } from "@/lib/auth-client";
import BaseButton from "@/components/ui/BaseButton";
import BaseInput from "@/components/ui/BaseInput";
import { useToast } from "@/components/ui/Toast";

type FormLoginProps = {
  destino?: string;
};

export default function FormLogin({ destino = "/painel" }: FormLoginProps) {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroGeral(null);

    const emailLimpo = email.trim().toLowerCase();
    if (!emailLimpo || !senha) {
      const msg = "Informe seu e-mail corporativo e a senha.";
      setErroGeral(msg);
      toast.erro(msg);
      return;
    }

    setCarregando(true);
    try {
      const res = await authClient.signIn.email({
        email: emailLimpo,
        password: senha,
      });

      if (res.error) {
        const msgBruta = res.error.message ?? "";
        const suspensa = /banned|suspended/i.test(msgBruta);
        const msg = suspensa
          ? "Esta conta está suspensa. Procure o administrador do sistema."
          : "E-mail ou senha inválidos, ou conta não autorizada.";
        setErroGeral(msg);
        toast.erro(msg);
        return;
      }

      toast.sucesso("Acesso autorizado. Abrindo o painel...");
      router.push(destino);
      router.refresh();
    } catch {
      const msg = "Não foi possível validar seu acesso agora. Tente novamente.";
      setErroGeral(msg);
      toast.erro(msg);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-5" noValidate>
      <BaseInput
        label="E-mail autorizado"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="nome@orgao.gov.br"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        leftIcon={<EnvelopeIcon className="h-4 w-4" />}
        required
      />

      <BaseInput
        label="Senha"
        type="password"
        name="password"
        autoComplete="current-password"
        placeholder="Digite sua senha"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        leftIcon={<LockClosedIcon className="h-4 w-4" />}
        required
      />

      {erroGeral && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {erroGeral}
        </div>
      )}

      <BaseButton type="submit" variant="primary" size="lg" fullWidth loading={carregando}>
        {carregando ? "Verificando credenciais..." : "Entrar agora"}
      </BaseButton>
    </form>
  );
}
