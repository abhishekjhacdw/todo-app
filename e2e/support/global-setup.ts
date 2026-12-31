import { resetDatabaseForScenario } from './seed'

async function globalSetup() {
  resetDatabaseForScenario('FAC-005')
}

export default globalSetup
