Para crear un menú interactivo en Node.js usando Chalk (para colores) y Commander.js (para CLI), combina con Inquirer.js para la interactividad real, ya que Commander maneja comandos y opciones, no menús de selección directa. [betterstack](https://betterstack.com/community/guides/scaling-nodejs/commander-explained/)

## Instalación
Instala los paquetes necesarios:
```
npm install commander chalk inquirer
```
Esto configura Commander para comandos, Chalk para estilos y Inquirer para prompts interactivos como listas. [betterstack](https://betterstack.com/community/guides/scaling-nodejs/commander-explained/)

## Estructura básica
Crea un archivo `cli.js` con shebang para ejecutarlo directamente:
```javascript
#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import inquirer from 'inquirer';

const program = new Command()
  .name('mi-cli')
  .description('CLI con menú interactivo')
  .version('1.0.0');

program
  .command('menu')
  .description('Muestra menú interactivo')
  .action(menuInteractivo);

program.parse();

async function menuInteractivo() {
  const respuestas = await inquirer.prompt([
    {
      type: 'list',
      name: 'opcion',
      message: chalk.cyan('Selecciona una opción:'),
      choices: [
        'Opción 1',
        'Opción 2',
        chalk.red('Salir')
      ]
    }
  ]);

  if (respuestas.opcion === 'Opción 1') {
    console.log(chalk.green('Ejecutando opción 1'));
  } else if (respuestas.opcion === 'Opción 2') {
    console.log(chalk.blue('Ejecutando opción 2'));
  } else {
    console.log(chalk.yellow('¡Adiós!'));
    process.exit(0);
  }
}
```
Ejecuta con `./cli.js menu` (usa `chmod +x cli.js` en Unix). [freecodecamp](https://www.freecodecamp.org/news/nodejs-tutorial-build-a-task-manager-cli-tool/)

## Comandos avanzados
Agrega subcomandos en Commander e integra menús en acciones:
- Comando `menu` lanza el prompt de lista con flechas.
- Usa `chalk.green.bold()` para títulos y `process.exit()` para salir.