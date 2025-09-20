import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import NFTBox from "./NFTBox"
import Link from "next/link"

interface NFTItem {
    seller: string
    nftAddress: string
    price: string
    tokenId: string
    contractAddress: string
    txHash: string
    blockNumber: string
}

interface BoughtCanceled {
    nftAddress: string
    tokenId: string
}

interface NFTQueryResponse {
    data: {
        allItemListeds?: {
            nodes: NFTItem[]
        }
        allItemCanceleds?: {
            nodes: BoughtCanceled[]
        }
        allItemBoughts?: {
            nodes: BoughtCanceled[]
        }
    }
}

const GET_RECENTLY_LISTED_NFTS = `
    query AllItemListeds {
  allItemListeds(first: 20, orderBy: [BLOCK_NUMBER_DESC, TX_INDEX_DESC]) {
    nodes {
      seller
      nftAddress
      price
      tokenId
      contractAddress
      txHash
      blockNumber
    }
  }

  allItemCanceleds {
    nodes {
      nftAddress
      tokenId
    }
  }

  allItemBoughts {
    nodes {
      nftAddress
      tokenId
    }
  }
}
`

function NFTSkeleton() {
    return (
        <div className="animate-pulse rounded-xl border border-gray-200 bg-gray-100 p-4 shadow-sm">
            <div className="h-40 w-full rounded-lg bg-gray-300" />
            <div className="mt-4 h-4 w-3/4 rounded bg-gray-300" />
            <div className="mt-2 h-4 w-1/2 rounded bg-gray-300" />
        </div>
    )
}

async function fetchNFTs(): Promise<NFTQueryResponse> {
    const response = await fetch("/api/graphql", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            query: GET_RECENTLY_LISTED_NFTS,
        }),
    })
    return response.json()
}

function useRecentlyListedNFTs() {
    const { data, isLoading, error } = useQuery<NFTQueryResponse>({
        queryKey: ["recentNFTs"],
        queryFn: fetchNFTs,
        staleTime: 1000 * 60 * 5, // 5 minutes
    })

    const nftDataList = useMemo(() => {
        if (!data) return []

        const boughtNFTs = new Set<string>()
        const cancelledNFTs = new Set<string>()

        data?.data?.allItemBoughts?.nodes?.forEach((item) => {
            boughtNFTs.add(`${item.nftAddress}-${item.tokenId}`)
        })

        data?.data?.allItemCanceleds?.nodes?.forEach((item) => {
            cancelledNFTs.add(`${item.nftAddress}-${item.tokenId}`)
        })

        const availNFTs = data?.data?.allItemListeds?.nodes?.filter((item) => {
            const key = `${item.nftAddress}-${item.tokenId}`
            return !boughtNFTs.has(key) && !cancelledNFTs.has(key)
        })

        const recentNFTs = availNFTs?.slice(0, 100) // Limit to 100 items
        return recentNFTs?.map((nft) => ({
            tokenId: nft.tokenId,
            contractAddress: nft.nftAddress,
            price: nft.price,
        })) || []
    }, [data])

    return { isLoading, error, nftDataList }
}
// Main component that uses the custom hook
export default function RecentlyListedNFTs() {
    const { isLoading, error, nftDataList } = useRecentlyListedNFTs()
    return (
        <div className="container mx-auto px-4 py-8">
            <div className="mt-8 text-center">
                <Link
                    href="/list-nft"
                    className="inline-block py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    List Your NFT
                </Link>
            </div>
            <h2 className="text-2xl font-bold mb-6">Recently Listed NFTs</h2>

            {!isLoading && <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4">

                {nftDataList.map(nft =>
                (<Link href={`/buy-nft/${nft.contractAddress}/${nft.tokenId}`} key={`${nft.contractAddress}-${nft.tokenId}-${nft.price}`}>
                    <NFTBox key={`${nft.contractAddress}-${nft.tokenId}-${nft.price}`} tokenId={nft.tokenId} contractAddress={nft.contractAddress} price={nft.price} />
                </Link>
                ))
                }
            </div>}
            <div className="mt-4 text-center">
                {isLoading && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <NFTSkeleton key={i} />
                        ))}
                    </div>
                )}
                {error && <p className="text-red-500">Error fetching NFTs</p>}
                {!isLoading && !error && nftDataList.length === 0 && <p>No NFTs found</p>}
            </div>
        </div>
    )
}
