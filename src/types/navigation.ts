export enum MainDestination {
  HOME = 'home',
  SIMULATOR = 'simulator',
  CELLS = 'cells',
  HEPATOCYTE = 'hepatocyte',
  TABLE = 'table',
}

export const MAIN_DESTINATIONS: Array<{
  route: MainDestination;
  label: string;
}> = [
  { route: MainDestination.HOME, label: 'Início' },
  { route: MainDestination.SIMULATOR, label: 'Corpo PK' },
  { route: MainDestination.CELLS, label: 'Alvos' },
  { route: MainDestination.HEPATOCYTE, label: 'Hepatócito' },
  { route: MainDestination.TABLE, label: 'Tabela' },
];
