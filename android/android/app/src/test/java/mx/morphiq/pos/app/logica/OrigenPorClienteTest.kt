package mx.morphiq.pos.app.logica

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * El origen permitido con CADA cliente de la carpeta `clientes` (don-poncho, morphiq…): el puente y la navegación
 * son sólo de su dominio exacto; el de otro cliente, un subdominio, el dominio sin «www.» o un primo con el
 * mismo final se niegan. Lee las fichas reales del repo (el directorio de trabajo de estas pruebas es `android/android/app`).
 */
class OrigenPorClienteTest {
    private val clientes: Map<String, String> = File("../../../clientes")
        .listFiles { f -> f.isFile && f.name.endsWith(".json") }!!
        .associate { f ->
            val texto = f.readText()
            val id = Regex("\"id\"\\s*:\\s*\"([^\"]+)\"").find(texto)!!.groupValues[1]
            val dominio = Regex("\"dominio\"\\s*:\\s*\"([^\"]+)\"").find(texto)!!.groupValues[1]
            id to dominio
        }

    @Test fun `hay al menos dos clientes con dominio propio`() {
        assertTrue(clientes.containsKey("morphiq"))
        assertTrue(clientes.size >= 2)
        assertEquals(clientes.size, clientes.values.toSet().size)
    }

    @Test fun `cada cliente permite su dominio y niega el de los demas y los parecidos`() {
        for ((id, dominio) in clientes) {
            assertTrue("$id: su dominio", OrigenPermitido.esPermitido("https://$dominio/", dominio))
            assertTrue("$id: su dominio con ruta", OrigenPermitido.esPermitido("https://$dominio/n/negocio/login-pos?x=1#y", dominio))
            assertTrue("$id: mayusculas", OrigenPermitido.esPermitido("HTTPS://${dominio.uppercase()}/", dominio))
            assertFalse("$id: http", OrigenPermitido.esPermitido("http://$dominio/", dominio))
            assertFalse("$id: subdominio", OrigenPermitido.esPermitido("https://x.$dominio/", dominio))
            assertFalse("$id: primo", OrigenPermitido.esPermitido("https://x$dominio/", dominio))
            assertFalse("$id: truco con @", OrigenPermitido.esPermitido("https://$dominio@evil.com/", dominio))
            assertFalse("$id: truco con ruta", OrigenPermitido.esPermitido("https://evil.com/$dominio", dominio))
            assertFalse("$id: puerto ajeno", OrigenPermitido.esPermitido("https://$dominio:8443/", dominio))
            if (dominio.startsWith("www.")) {
                assertFalse("$id: el dominio sin www. no es el del cliente", OrigenPermitido.esPermitido("https://${dominio.removePrefix("www.")}/", dominio))
            }
            for ((otroId, otroDominio) in clientes) {
                if (otroId != id) assertFalse("$id niega a $otroId", OrigenPermitido.esPermitido("https://$otroDominio/", dominio))
            }
            assertEquals(setOf("https://${dominio.lowercase()}", "https://localhost"), OrigenPermitido.origenes(dominio))
        }
    }
}
