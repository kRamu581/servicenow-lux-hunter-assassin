import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-color-swatch|campusdemo': {
                        table: 'sys_aix_color_swatch'
                        id: '86a6a3720a2a6af714f7b89ec85b8bbd'
                    }
                    'aiux-experience-page-rel|x-1956908-campusde-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '9cb7ffe6b24c52218d1ebe27a0b4888b'
                    }
                    'aiux-experience-page-rel|x-1956908-campusde-hunter-assassin-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '87f48aed888625fd8ba496fb244ed5bc'
                    }
                    'aiux-experience-page-rel|x-1956908-campusde-incidents-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '77d27fd4cb84c2b7629e61d806b037d0'
                    }
                    'aiux-experience-page-rel|x-1956908-campusde-shadow-assassin-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '130dc691050c5fcbce70f3975cfb8f2d'
                        deleted: true
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: 'e91900ca3f28fdab8b1002cc3d278343'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: 'e5fae8f04a9c1cfe6028bc3792eacd46'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: 'b7261c67f96e2b6a5950e7b6f68cdeb5'
                    }
                    'aiux-experience|campusdemo': {
                        table: 'sys_aix_experience'
                        id: '99e3fdecc8e1ef9a81eafb45dd2c1aa0'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: 'b4c2abc27540a4c3f28145b0c279c87b'
                    }
                    'aiux-page-widget|x-1956908-campusde-home-page': {
                        table: 'sys_aix_widget'
                        id: '467ef925a383575bd366ceea441822ef'
                    }
                    'aiux-page-widget|x-1956908-campusde-hunter-assassin-page': {
                        table: 'sys_aix_widget'
                        id: '3a71563b32ae09783fb1a46866b19784'
                    }
                    'aiux-page-widget|x-1956908-campusde-incidents-page': {
                        table: 'sys_aix_widget'
                        id: '7275255cce2f92cbd9fcecbadd23218f'
                    }
                    'aiux-page-widget|x-1956908-campusde-shadow-assassin-page': {
                        table: 'sys_aix_widget'
                        id: 'e081f03af8dadbc76d154ea808c50903'
                        deleted: true
                    }
                    'aiux-page|x-1956908-campusde-home-page': {
                        table: 'sys_aix_page'
                        id: 'de601027ea4dc636e36884c9a699293d'
                    }
                    'aiux-page|x-1956908-campusde-hunter-assassin-page': {
                        table: 'sys_aix_page'
                        id: '4dd778d3a375ee7783e654ac102bb200'
                    }
                    'aiux-page|x-1956908-campusde-incidents-page': {
                        table: 'sys_aix_page'
                        id: 'ed60c1f69ce347cbf59de684980324e5'
                    }
                    'aiux-page|x-1956908-campusde-shadow-assassin-page': {
                        table: 'sys_aix_page'
                        id: '978e05547936f7d0f1e73caa11346eeb'
                        deleted: true
                    }
                    'aiux-project|x_1956908_campusde_campusdemo': {
                        table: 'sys_aix_project'
                        id: '5fa1fece61a15ea8b04120dea467ba53'
                    }
                    'aiux-theme|campusdemo': {
                        table: 'sys_aix_theme'
                        id: 'c74b3331893337bb66bfa6f9a0a1291c'
                    }
                    'aiux-widget|aiux-hello-world': {
                        table: 'sys_aix_widget'
                        id: '77d0cab0dee1319cd51cde2ecb9c5b4c'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: 'c3b835ef40d648d9acb089c101459e03'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: 'd70ea365c4b24c779cc83007042969a9'
                    }
                    'sys-analytics-app|campusdemo': {
                        table: 'sys_analytics_app'
                        id: '2cd9617a2cf88b7080655081c34fa0fc'
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: '1575f77361b84d159ef2b6c7aa0bcf08'
                        key: {
                            application_file: '5fa1fece61a15ea8b04120dea467ba53'
                            source_artifact: '9cfa18ecc3904612ac073f5b985918f3'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact'
                        id: '9cfa18ecc3904612ac073f5b985918f3'
                        key: {
                            name: 'aiux-source 5fa1fece61a15ea8b04120dea467ba53'
                        }
                    },
                ]
            }
        }
    }
}
