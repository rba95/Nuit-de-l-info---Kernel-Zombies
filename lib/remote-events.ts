export type RemoteCommand = {game:'casse'|'canon'; action:string; x?:number; y?:number; weapon?:string; mode?:'arcade'|'detente'};
export type RemoteEvent = {command:RemoteCommand; handled?:boolean; error?:string};
export function commandGame(command:RemoteCommand) {
  const detail:RemoteEvent = {command};
  window.dispatchEvent(new CustomEvent('kernel:command', {detail}));
  if (!detail.handled) throw new Error('Jeu indisponible sur cette page.');
  if (detail.error) throw new Error(detail.error);
}
export function snapshotGames() {
  const detail:Record<string, unknown> = {};
  window.dispatchEvent(new CustomEvent('kernel:snapshot', {detail}));
  return detail;
}
