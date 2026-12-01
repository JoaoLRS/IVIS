export function telefoneValido(valor: string): boolean {
  if (!/^[+()0-9 .-]+$/.test(valor.trim())) return false;
  const digitos = valor.replace(/\D/g, "");
  const nacional = digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
  return /^[1-9][0-9](?:[2-5][0-9]{7}|9[0-9]{8})$/.test(nacional);
}
